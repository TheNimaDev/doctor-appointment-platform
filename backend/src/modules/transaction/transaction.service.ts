import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { checkDatabaseError } from '@/lib';
import { DatabaseService } from '@/modules/database/database.service';
import { HttpService } from '@/modules/http/http.service';
import { PaymentService } from '@/modules/payment/payment.service';
import { PaymentStatus } from '@/modules/payment/enums';
import type {
  BaseException,
  CreateTransactionPayload,
  FindTransactionByIdPayload,
  FindTransactionsByPaymentIdPayload,
  FindTransactionsPayload,
  SafePayment,
  TransactionResponse,
  TransactionsResponse,
  VerifyZibalPaymentPayload,
  ZibalCallbackStatus,
  ZibalRequestPayload,
  ZibalRequestResponse,
  ZibalVerifyPayload,
} from '@/types';
import {
  ZIBAL_FAILED_STATUSES,
  ZIBAL_PENDING_STATUSES,
  ZIBAL_REFUND_AND_REVERSAL_STATUSES,
  ZIBAL_VERIFY_RESULTS,
} from './constants';
import { Transaction } from './entities';
import { TransactionStatus } from './enums';

const zibalTimeZone = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Tehran', timeZoneName: 'longOffset' });

type ZibalResult = Record<string, unknown> & { result: number };

function isValidZibalTrackId(trackId: unknown): trackId is string {
  return typeof trackId === 'string' && /^[1-9]\d{0,15}$/.test(trackId) && Number.isSafeInteger(Number(trackId));
}

@Injectable()
export class TransactionService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    private readonly paymentService: PaymentService,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly databaseService: DatabaseService,
  ) {}

  /**
   * Get the appropriate Transaction repository.
   *
   * - Uses the transaction manager repository when provided.
   * - Falls back to the default repository otherwise.
   */
  private getRepository(manager?: EntityManager): Repository<Transaction> {
    return manager?.getRepository(Transaction) ?? this.transactionRepository;
  }

  /**
   * Verify the payment attempt identified by the Zibal callback.
   */
  async verifyZibalPayment(payload: VerifyZibalPaymentPayload): Promise<ZibalCallbackStatus> {
    const { trackId } = payload;
    if (!isValidZibalTrackId(trackId)) {
      throw new BadRequestException({
        message: 'Invalid payment tracking ID.',
        error: 'Invalid Payment Tracking ID',
      } satisfies BaseException);
    }

    try {
      const matches = await this.getRepository().find({
        where: { trackId },
        take: 2,
      });
      const [candidate] = matches;
      if (!candidate) {
        throw new NotFoundException({
          message: 'Payment transaction not found.',
          error: 'Transaction Not Found',
        } satisfies BaseException);
      }
      if (matches.length > 1) {
        throw new ConflictException({
          message: 'Payment tracking ID is ambiguous.',
          error: 'Ambiguous Payment Tracking ID',
        } satisfies BaseException);
      }

      return await this.databaseService.dataSource.transaction(async (manager) => {
        const { payment } = await this.paymentService.findById({
          id: candidate.paymentId,
          manager,
          lockForUpdate: true,
        });
        const repository = this.getRepository(manager);
        const transaction = await repository.findOne({
          where: { id: candidate.id, paymentId: payment.id, trackId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!transaction) {
          throw new NotFoundException({
            message: 'Payment transaction not found.',
            error: 'Transaction Not Found',
          } satisfies BaseException);
        }
        if (transaction.status === TransactionStatus.SUCCESS) {
          return { status: payment.status === PaymentStatus.REFUNDED ? PaymentStatus.REFUNDED : PaymentStatus.SUCCESS };
        }
        if (payment.status === PaymentStatus.REFUNDED) {
          return {
            status: transaction.status === TransactionStatus.FAILED ? PaymentStatus.FAILED : PaymentStatus.PENDING,
          };
        }

        const credentials = {
          merchant: this.configService.getOrThrow<string>('ZIBAL_MERCHANT_ID'),
          trackId: Number(transaction.trackId),
        };
        const verification = await this.requestZibalResult('verify', credentials);
        const needsInquiry =
          verification.result === ZIBAL_VERIFY_RESULTS.ALREADY_VERIFIED ||
          verification.result === ZIBAL_VERIFY_RESULTS.UNPAID_OR_FAILED;
        const result = needsInquiry ? await this.requestZibalResult('inquiry', credentials) : verification;

        if (needsInquiry && result.result === 100 && typeof result.status === 'number' && result.status !== 1) {
          return this.recordUnconfirmedZibalPayment({
            transaction,
            payment,
            verificationResult: verification.result,
            status: result.status,
            manager,
          });
        }

        if (
          result.result !== 100 ||
          result.status !== 1 ||
          typeof result.amount !== 'number' ||
          !Number.isSafeInteger(result.amount) ||
          result.amount <= 0 ||
          result.amount !== Number(transaction.amount) ||
          result.amount !== Number(payment.amount)
        ) {
          throw new BadGatewayException({
            message: 'Zibal did not confirm the expected payment.',
            error: 'Payment Verification Failed',
          } satisfies BaseException);
        }

        const reference = result.refNumber;
        const referenceId =
          (typeof reference === 'string' && /^\d{1,255}$/.test(reference)) ||
          (typeof reference === 'number' && Number.isSafeInteger(reference) && reference > 0)
            ? String(reference)
            : null;
        await repository.update(transaction.id, {
          status: TransactionStatus.SUCCESS,
          referenceId,
          response: {
            result: verification.result,
            status: result.status,
            amount: result.amount,
            ...(payment.status === PaymentStatus.SUCCESS && { isAdditionalPayment: true }),
          },
        });
        if (payment.status !== PaymentStatus.SUCCESS) {
          await this.paymentService.updateStatus({
            id: payment.id,
            status: PaymentStatus.SUCCESS,
            paidAt: this.parseZibalPaidAt(result.paidAt),
            manager,
          });
        }
        return { status: PaymentStatus.SUCCESS };
      });
    } catch (error) {
      checkDatabaseError({
        e: error as Error,
        mainResource: 'Transaction',
      });
    }
  }

  /**
   * Record an inquiry that did not report a verified payment.
   */
  private async recordUnconfirmedZibalPayment(payload: {
    transaction: Transaction;
    payment: SafePayment;
    verificationResult: number;
    status: number;
    manager: EntityManager;
  }): Promise<ZibalCallbackStatus> {
    const { transaction, payment, verificationResult, status, manager } = payload;
    const repository = this.getRepository(manager);
    const refundOrReversalStatus = ZIBAL_REFUND_AND_REVERSAL_STATUSES.get(status);

    if (refundOrReversalStatus) {
      if (transaction.response?.status !== status) {
        await repository.update(transaction.id, {
          response: { ...transaction.response, result: verificationResult, status },
        });
      }
      return refundOrReversalStatus;
    }

    if (status === 21) {
      throw new BadGatewayException({
        message: 'Zibal reported an invalid merchant.',
        error: 'Invalid Zibal Merchant',
      } satisfies BaseException);
    }

    const isFailed = ZIBAL_FAILED_STATUSES.has(status);
    if (!isFailed && !ZIBAL_PENDING_STATUSES.has(status)) {
      throw new BadGatewayException({
        message: 'Zibal did not report a conclusive payment state.',
        error: 'Inconclusive Zibal Payment Status',
      } satisfies BaseException);
    }

    const attemptStatus = isFailed ? TransactionStatus.FAILED : TransactionStatus.PENDING;
    if (transaction.status !== attemptStatus) {
      await repository.update(transaction.id, {
        status: attemptStatus,
        response: { result: verificationResult, status },
      });
    }

    if (payment.status !== PaymentStatus.SUCCESS) {
      const hasPendingAttempt =
        !isFailed || (await repository.existsBy({ paymentId: payment.id, status: TransactionStatus.PENDING }));
      const paymentStatus = hasPendingAttempt ? PaymentStatus.PENDING : PaymentStatus.FAILED;
      if (payment.status !== paymentStatus) {
        await this.paymentService.updateStatus({ id: payment.id, status: paymentStatus, manager });
      }
    }

    return { status: isFailed ? PaymentStatus.FAILED : PaymentStatus.PENDING };
  }

  private parseZibalPaidAt(value: unknown): Date | null {
    if (typeof value !== 'string') {
      return null;
    }

    const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/.exec(value);
    if (!match) {
      return null;
    }
    const [, dateTime, fraction = '', offset] = match;
    const wallTime = new Date(`${dateTime}${fraction}Z`);
    if (!Number.isFinite(wallTime.getTime()) || !wallTime.toISOString().startsWith(dateTime)) {
      return null;
    }
    if (offset) {
      const instant = new Date(`${dateTime}${fraction}${offset}`);
      return Number.isFinite(instant.getTime()) ? instant : null;
    }

    // Zibal's examples omit the offset. Use the project's Tehran zone and reject ambiguous local times.
    const offsetAt = (instant: Date): string | undefined =>
      zibalTimeZone
        .formatToParts(instant)
        .find((part) => part.type === 'timeZoneName')
        ?.value.slice(3);
    const day = 86_400_000;
    const offsets = new Set([
      offsetAt(new Date(wallTime.getTime() - day)),
      offsetAt(new Date(wallTime.getTime() + day)),
    ]);
    const instants = [...offsets]
      .filter((zoneOffset): zoneOffset is string => !!zoneOffset)
      .map((zoneOffset) => ({ zoneOffset, instant: new Date(`${dateTime}${fraction}${zoneOffset}`) }))
      .filter(({ zoneOffset, instant }) => Number.isFinite(instant.getTime()) && offsetAt(instant) === zoneOffset);
    return instants.length === 1 ? instants[0].instant : null;
  }

  private async requestZibalResult(endpoint: 'verify' | 'inquiry', data: ZibalVerifyPayload): Promise<ZibalResult> {
    const url = new URL(`/v1/${endpoint}`, this.configService.getOrThrow<string>('ZIBAL_URL')).toString();
    let response: unknown;
    try {
      response = await this.httpService.post<ZibalVerifyPayload>({ url, data });
    } catch {
      throw new BadGatewayException({
        message: 'Could not check the payment with Zibal.',
        error: 'Zibal Request Failed',
      } satisfies BaseException);
    }

    if (!response || typeof response !== 'object' || !('result' in response) || !Number.isInteger(response.result)) {
      throw new BadGatewayException({
        message: 'Invalid response from Zibal.',
        error: 'Invalid Zibal Response',
      } satisfies BaseException);
    }
    return response as ZibalResult;
  }

  /**
   * Create a Transaction.
   */
  async createTransaction(payload: CreateTransactionPayload): Promise<TransactionResponse> {
    if (payload.gateway !== 'zibal') {
      throw new BadRequestException({
        message: 'Only the Zibal payment gateway is supported.',
        error: 'Unsupported Payment Gateway',
      } satisfies BaseException);
    }

    const repository = this.getRepository(payload.manager);

    try {
      const { payment } = await this.paymentService.findById({
        id: payload.paymentId,
        manager: payload.manager,
      });

      if (payment.status !== PaymentStatus.PENDING && payment.status !== PaymentStatus.FAILED) {
        throw new ConflictException({
          message: 'This payment cannot be paid in its current state.',
          error: 'Invalid Payment Status',
        } satisfies BaseException);
      }

      const amount = Number(payment.amount);
      if (!/^\d+(?:\.0+)?$/.test(payment.amount) || !Number.isSafeInteger(amount) || amount <= 0) {
        throw new BadRequestException({
          message: 'Payment amount must be a positive whole number in rials.',
          error: 'Invalid Payment Amount',
        } satisfies BaseException);
      }

      const url = new URL('/v1/request', this.configService.getOrThrow<string>('ZIBAL_URL')).toString();
      const data: ZibalRequestPayload = {
        merchant: this.configService.getOrThrow('ZIBAL_MERCHANT_ID'),
        callbackUrl: this.configService.getOrThrow('ZIBAL_CALLBACK_URL'),
        amount,
        description: 'Payment for appointment ' + payment.appointmentId,
      };

      let response: unknown;
      try {
        response = await this.httpService.post<ZibalRequestPayload, ZibalRequestResponse>({ url, data });
      } catch {
        throw new BadGatewayException({
          message: 'Could not create a payment request with Zibal.',
          error: 'Zibal Request Failed',
        } satisfies BaseException);
      }

      if (
        !response ||
        typeof response !== 'object' ||
        !('result' in response) ||
        response.result !== 100 ||
        !('trackId' in response) ||
        typeof response.trackId !== 'number' ||
        !isValidZibalTrackId(String(response.trackId))
      ) {
        throw new BadGatewayException({
          message: 'Invalid response from Zibal.',
          error: 'Invalid Zibal Response',
        } satisfies BaseException);
      }

      const transaction = repository.create({
        paymentId: payment.id,
        gateway: 'zibal',
        amount: payment.amount,
        trackId: String(response.trackId),
      });

      const saved = await repository.save(transaction);

      return {
        transaction: saved,
      };
    } catch (error) {
      checkDatabaseError({
        e: error as Error,
        mainResource: 'Transaction',
      });
    }
  }

  /**
   * Get a Transaction by ID.
   */
  async getById(payload: FindTransactionByIdPayload): Promise<TransactionResponse> {
    const repository = this.getRepository(payload.manager);

    const transaction = await repository.findOne({
      where: {
        id: payload.id,
      },
    });

    if (!transaction) {
      throw new NotFoundException({
        message: 'Transaction not found in database.',
        error: 'Transaction Not Found',
      } satisfies BaseException);
    }

    return {
      transaction,
    };
  }

  /**
   * Find all Transactions by payment ID.
   */
  async findByPaymentId(payload: FindTransactionsByPaymentIdPayload): Promise<TransactionsResponse> {
    const repository = this.getRepository(payload.manager);

    const transactions = await repository.find({
      where: {
        paymentId: payload.paymentId,
      },
      order: {
        createdAt: 'DESC',
      },
    });

    return {
      transactions,
    };
  }

  /**
   * Find all Transactions.
   */
  async findAll(payload: FindTransactionsPayload): Promise<TransactionsResponse> {
    const repository = this.getRepository(payload.manager);

    const transactions = await repository.find({
      where: {
        ...(payload.status !== undefined && {
          status: payload.status,
        }),
      },
      order: {
        createdAt: 'DESC',
      },
    });

    return {
      transactions,
    };
  }
}
