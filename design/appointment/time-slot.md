# TimeSlot Entity Design

## Purpose

مدیریت بازه‌های زمانی قابل رزرو برای پزشک.

TimeSlot ها از روی `DoctorSchedule` تولید می‌شوند و مشخص می‌کنند که در یک زمان مشخص، امکان رزرو نوبت وجود دارد یا خیر.

Example:

```text
Doctor Schedule:

Clinic:

مطب تهران

Saturday:

09:00 - 13:00

Slot Duration:

30 minutes
```

Generated TimeSlots:

```text
09:00
09:30
10:00
10:30
11:00
11:30
12:00
12:30
```

---

# Fields

| Field      | Type     | Nullable | Description                                   |
| ---------- | -------- | -------- | --------------------------------------------- |
| id         | UUID     | ❌       | Primary Key                                   |
| scheduleId | UUID     | ❌       | FK → DoctorSchedule                           |
| clinicId   | UUID     | ❌       | FK → Clinic                                   |
| doctorId   | UUID     | ❌       | FK → Doctor                                   |
| date       | date     | ❌       | تاریخ دقیق Slot                               |
| startTime  | time     | ❌       | زمان شروع                                     |
| endTime    | time     | ❌       | زمان پایان                                    |
| status     | enum     | ❌       | AVAILABLE / HELD / BOOKED / BLOCKED / EXPIRED |
| createdAt  | datetime | ❌       | زمان ایجاد                                    |
| updatedAt  | datetime | ❌       | زمان بروزرسانی                                |
| deletedAt  | datetime | ✅       | Soft Delete                                   |

---

# Field Details

## scheduleId

Schedule اصلی که این Slot از آن ساخته شده است.

Example:

```text
DoctorSchedule:

Saturday
09:00 - 13:00

TimeSlots:

09:00
09:30
10:00
```

---

## doctorId

پزشکی که این Slot متعلق به او است.

این فیلد برای Query سریع مربوط به پزشک استفاده می‌شود.

Example:

```text
Find available slots:

Doctor + Date + Status
```

---

## clinicId

مکانی که نوبت در آن ارائه می‌شود.

Example:

```text
Clinic:

مطب تهران
```

---

## date

تاریخ واقعی Slot.

تفاوت:

Schedule:

```text
Saturday
```

TimeSlot:

```text
2026-08-01 Saturday 09:00
```

---

## status

وضعیت Slot را مشخص می‌کند.

---

# Enum

## TimeSlotStatus

```ts
export enum TimeSlotStatus {
  AVAILABLE = 'AVAILABLE',
  HELD = 'HELD',
  BOOKED = 'BOOKED',
  BLOCKED = 'BLOCKED',
  EXPIRED = 'EXPIRED',
}
```

---

# Status Description

## AVAILABLE

Slot قابل رزرو است.

Example:

```text
09:30

AVAILABLE
```

---

## HELD

Slot به‌صورت موقت برای یک بیمار نگه داشته شده و بیمار در حال تکمیل فرآیند پرداخت است.

این وضعیت دائمی نیست و معمولاً برای مدت محدودی مانند 10 دقیقه باقی می‌ماند.

Example:

```text
10:00

HELD

Appointment:
PENDING
```

اگر پرداخت در مهلت تعیین‌شده انجام نشود:

```text
HELD
  ↓
AVAILABLE
```

---

## BOOKED

Slot با موفقیت رزرو شده و Appointment مربوط به آن تأیید شده است.

Example:

```text
10:00

BOOKED

Appointment:
CONFIRMED
```

---

## BLOCKED

Slot توسط پزشک یا ادمین بسته شده و قابل رزرو نیست.

Example:

```text
Doctor Vacation
```

---

## EXPIRED

زمان واقعی Slot گذشته و دیگر قابل رزرو نیست.

Example:

```text
Yesterday 09:00

EXPIRED
```

نکته:

`EXPIRED` در TimeSlot به معنی گذشتن زمان خود Slot است، در حالی که `EXPIRED` در Appointment به معنی تمام‌شدن مهلت پرداخت یک رزرو است.

---

# Indexes

برای بهینه‌سازی Query مربوط به جستجوی Slotهای قابل رزرو برای یک پزشک:

```sql
INDEX(
    doctorId,
    date,
    status
)
```

---

# Unique Constraint

جلوگیری از ایجاد Slot تکراری:

```sql
UNIQUE(
    scheduleId,
    date,
    startTime
)
```

Example:

Wrong:

```text
Schedule:

Saturday

Date:

2026-08-01

09:00

09:00
```

---

# Relations

## Many To One

---

## TimeSlot → DoctorSchedule

```text
TimeSlot

N

↓

1

DoctorSchedule
```

Description:

هر Slot از یک Schedule ساخته می‌شود.

---

## Many To One

---

## TimeSlot → Doctor

```text
TimeSlot

N

↓

1

Doctor
```

Description:

هر Slot متعلق به یک پزشک است.

---

## Many To One

---

## TimeSlot → Clinic

```text
TimeSlot

N

↓

1

Clinic
```

Description:

هر Slot در یک مطب ارائه می‌شود.

---

## One To Many

## TimeSlot → Appointment

```text
TimeSlot

1

↓

0..N

Appointment
```

Description:

هر Slot می‌تواند چند Appointment تاریخی داشته باشد، اما در هر لحظه فقط یک Appointment فعال می‌تواند داشته باشد.

Example:

```text
10:00

↓

Appointment #125
```

> Business Rule: یک Slot نباید همزمان توسط دو بیمار رزرو شود.

---

# Slot Generation Flow

```text
Create, edit or activate DoctorSchedule

↓

Reconcile future slots in the same transaction

↓

Patient searches availability

↓

Return future AVAILABLE slots matching the active schedule
```

ساخت و فعال‌سازی برنامه، اسلات‌های آیندهٔ امروز تا شش روز بعد را در همان تراکنش ایجاد می‌کنند. ویرایش، غیرفعال‌سازی و حذف نرم نیز اسلات‌های آینده را در همان تراکنش تطبیق می‌دهند. Job زمان راه‌اندازی و Job روزانه از همین منطق با یک تراکنش جداگانه برای هر برنامه استفاده می‌کنند و برنامه را بعد از گرفتن قفل دوباره می‌خوانند.

تراکنش تطبیق با سطح `READ COMMITTED` آغاز می‌شود. مدیر دارای تراکنش فعال پذیرفته نمی‌شود تا بررسی سابقهٔ Appointment از snapshot قدیمی استفاده نکند. [قرارداد نوشتن برنامه](doctor-schedule.md#slot-generation) ترتیب بررسی‌ها و پاسخ‌های `400` و `409` را مشخص می‌کند. ترتیب قفل‌ها `Doctor (X) → Clinic (S) → DoctorClinic (S) → DoctorSchedule (X) → TimeSlot (X)` است.

تطبیق برای هر اسلات کاندید یک Query قفل جداگانه اجرا می‌کند، حتی اگر در پایان هیچ تغییری لازم نباشد. برنامه‌های پرتراکم می‌توانند مدت نگه‌داری قفل پزشک و انتظار رزروهای همان پزشک را افزایش دهند. هزینهٔ این مسیر زیر بار اندازه‌گیری نشده است.

کلید `(scheduleId, date, startTime)` ردیف‌های حذف نرم‌شده را هم شامل می‌شود. اسلات حذف‌نرم‌شدهٔ `AVAILABLE` فقط اگر بدون مالک و بدون سابقهٔ نوبت باشد قابل بازیابی است. تطبیق ردیف‌های `HELD`، `BOOKED`، `BLOCKED` و اسلات دارای سابقه را حفظ می‌کند. اگر بازهٔ جدید و ردیف تاریخی کلید یکسان و پایان متفاوت داشته باشند، بازهٔ جایگزین برای آن کلید منتشر نمی‌شود.

فهرست عمومی و مسیر رزرو، تطابق روز، ساعت شروع و ساعت پایان اسلات با برنامهٔ فعال فعلی را بررسی می‌کنند. رزرو این بررسی را زیر قفل انجام می‌دهد. مسیر عمومی در ورودی سرویس با گزینهٔ `publicAvailability` مشخص می‌شود و فیلتر وضعیت در مسیرهای داخلی مستقل است.

قواعد محاسبه و تطابق بازه‌ها در `schedule-intervals.ts` قرار دارند. تابع `planScheduleSlotChanges` تغییرات لازم را از روی داده‌های خوانده‌شده محاسبه می‌کند و `reconcileScheduleSlots` عملیات پایگاه داده را با مدیر همان تراکنش اجرا می‌کند.

---

# Slot Status Lifecycle

```text
AVAILABLE
    ↓
   HELD
    ↓
  BOOKED
```

اگر پرداخت انجام نشود:

```text
HELD
  ↓
AVAILABLE
```

اگر زمان Slot بگذرد:

```text
AVAILABLE
    ↓
EXPIRED
```

یا در صورت رزرو شدن:

```text
BOOKED
   ↓
EXPIRED
```

> `EXPIRED` نشان‌دهنده‌ی گذشتن زمان واقعی Slot است و ارتباطی با timeout پرداخت ندارد.

---

# Example

Doctor:

```text
Dr Ahmad
```

Clinic:

```text
مطب تهران
```

Schedule:

```text
Saturday
09:00 - 11:00
```

Generated:

| Time  | Status    |
| ----- | --------- |
| 09:00 | AVAILABLE |
| 09:30 | AVAILABLE |
| 10:00 | AVAILABLE |
| 10:30 | AVAILABLE |

---

# Booking Flow

Patient selects:

```text
10:00
```

System:

```text
Begin Transaction

↓

Lock TimeSlot
SELECT ... FOR UPDATE

↓

Check Status

↓

Check Slot is not expired

↓

Change:

AVAILABLE → HELD

↓

Create Appointment
status = PENDING
expiresAt = now + 10 minutes

↓

Create Payment

↓

Create Transaction

↓

Commit

↓

Redirect to Payment Gateway
```

بعد از پرداخت موفق:

```text
Gateway Callback

↓

Verify Payment

↓

Transaction → SUCCESS

↓

Payment → SUCCESS

↓

Appointment → CONFIRMED

↓

TimeSlot:

HELD → BOOKED
```

اگر پرداخت timeout شود:

```text
Appointment → EXPIRED

↓

TimeSlot:

HELD → AVAILABLE
```

---

# Business Rules

## Rule 1

هر Slot در هر لحظه فقط یک Appointment فعال می‌تواند داشته باشد.

---

## Rule 2

Slot های گذشته قابل رزرو نیستند.

---

## Rule 3

Slot مربوط به Schedule حذف شده نباید قابل استفاده باشد.

---

## Rule 4

تغییر وضعیت Slot در فرآیند Booking باید Transactional باشد.

برای جلوگیری از:

```
Two patients booking same slot
```

از Database Transaction و Pessimistic Lock استفاده می‌شود:

```
BEGIN

↓

SELECT ... FOR UPDATE

↓

Check AVAILABLE

↓

AVAILABLE → HELD

↓

Create Appointment

↓

COMMIT
```

---

## Rule 5

`HELD` یک وضعیت موقت برای فرآیند پرداخت است و نباید دائمی باقی بماند.

---

## Rule 6

پس از موفقیت پرداخت:

```
HELD → BOOKED
```

و پس از انقضای مهلت پرداخت:

```
HELD → AVAILABLE
```

---

## Rule 7

پس از رسیدن زمان Slot:

```
AVAILABLE → EXPIRED
```

و Slot دیگر قابل رزرو نیست.

---

# Usage

Used In:

- Doctor Calendar
- Appointment Booking
- Availability Search
- Reminder System
- Scheduling

---

# Future Improvements

- Online Meeting Slot
- Queue Number
- Waiting List
- Slot Priority
- Dynamic Pricing
- Emergency Slots
