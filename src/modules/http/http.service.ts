import { Injectable } from '@nestjs/common';
import { HttpService as NestHttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { PostHttpRequestPayload } from '@/types';

@Injectable()
export class HttpService {
  constructor(private readonly httpService: NestHttpService) {}

  async post<TRequest, TResponse = unknown>(payload: PostHttpRequestPayload<TRequest>): Promise<TResponse> {
    const response = await firstValueFrom(this.httpService.post<TResponse>(payload.url, payload.data));

    return response.data;
  }
}
