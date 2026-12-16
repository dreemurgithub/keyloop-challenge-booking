export interface DealershipSeed {
  name: string;
  address: string;
  bays: number;
  /** Technician name -> service type names they are qualified for ('*' = all). */
  technicians: Record<string, string[] | '*'>;
}

export interface CustomerSeed {
  fullName: string;
  email: string;
  phone?: string;
  vehicles: { make: string; model: string; year: number }[];
}

export interface TenantSeed {
  companyName: string;
  timezone: string;
  dealerships: DealershipSeed[];
  customers: CustomerSeed[];
  /** How many appointments to attempt booking over the next working days. */
  appointmentAttempts: number;
}

export const SERVICE_TYPES: { name: string; durationMinutes: number }[] = [
  { name: 'Oil change', durationMinutes: 45 },
  { name: 'Tyre rotation', durationMinutes: 30 },
  { name: 'Brake inspection', durationMinutes: 60 },
  { name: 'Diagnostics', durationMinutes: 90 },
  { name: 'Full service', durationMinutes: 180 },
  { name: 'Bodywork repair', durationMinutes: 240 },
];

const BASIC = ['Oil change', 'Tyre rotation'];
const MECHANIC = ['Oil change', 'Tyre rotation', 'Brake inspection', 'Full service'];
const ELECTRICS = ['Diagnostics', 'Oil change'];
const BODY = ['Bodywork repair'];

export const TENANTS: TenantSeed[] = [
  {
    companyName: 'Saigon Motors',
    timezone: 'Asia/Ho_Chi_Minh',
    appointmentAttempts: 40,
    dealerships: [
      {
        name: 'Saigon Motors – District 1',
        address: '12 Nguyen Hue, District 1, Ho Chi Minh City',
        bays: 4,
        technicians: { 'Nguyen Van An': '*', 'Tran Thi Binh': MECHANIC, 'Le Minh Chau': ELECTRICS, 'Pham Quoc Dung': BODY },
      },
      {
        name: 'Saigon Motors – Thu Duc',
        address: '88 Vo Van Ngan, Thu Duc City',
        bays: 2,
        technicians: { 'Hoang Gia Huy': MECHANIC, 'Vo Thanh Long': BASIC },
      },
    ],
    customers: [
      { fullName: 'Nguyen Thi Lan', email: 'lan.nguyen@example.vn', phone: '+84 90 123 4567', vehicles: [{ make: 'Toyota', model: 'Vios', year: 2021 }] },
      { fullName: 'Tran Van Minh', email: 'minh.tran@example.vn', vehicles: [{ make: 'Honda', model: 'City', year: 2019 }, { make: 'VinFast', model: 'VF 8', year: 2024 }] },
      { fullName: 'Le Thi Hoa', email: 'hoa.le@example.vn', phone: '+84 91 555 0102', vehicles: [{ make: 'Mazda', model: 'CX-5', year: 2022 }] },
      { fullName: 'Pham Duc Tuan', email: 'tuan.pham@example.vn', vehicles: [{ make: 'Hyundai', model: 'Accent', year: 2020 }] },
      { fullName: 'Do Thu Trang', email: 'trang.do@example.vn', vehicles: [{ make: 'Kia', model: 'Seltos', year: 2023 }] },
      { fullName: 'Bui Quang Khai', email: 'khai.bui@example.vn', phone: '+84 93 777 8899', vehicles: [{ make: 'Ford', model: 'Ranger', year: 2018 }] },
    ],
  },
  {
    companyName: 'London Auto Group',
    timezone: 'Europe/London',
    appointmentAttempts: 50,
    dealerships: [
      {
        name: 'London Auto – Camden',
        address: '200 Camden High Street, London NW1',
        bays: 3,
        technicians: { 'Oliver Smith': '*', 'Amelia Jones': MECHANIC, 'Harry Taylor': ELECTRICS },
      },
      {
        name: 'London Auto – Croydon',
        address: '45 Purley Way, Croydon CR0',
        bays: 5,
        technicians: { 'Isla Brown': MECHANIC, 'George Wilson': MECHANIC, 'Ava Davies': BODY, 'Noah Evans': ELECTRICS, 'Mia Thomas': BASIC },
      },
    ],
    customers: [
      { fullName: 'James Walker', email: 'james.walker@example.co.uk', phone: '+44 20 7946 0011', vehicles: [{ make: 'Ford', model: 'Focus', year: 2018 }] },
      { fullName: 'Sophie Wright', email: 'sophie.wright@example.co.uk', vehicles: [{ make: 'Vauxhall', model: 'Corsa', year: 2020 }] },
      { fullName: 'William Hughes', email: 'will.hughes@example.co.uk', vehicles: [{ make: 'BMW', model: '320d', year: 2021 }, { make: 'Mini', model: 'Cooper', year: 2017 }] },
      { fullName: 'Emily Green', email: 'emily.green@example.co.uk', phone: '+44 7700 900123', vehicles: [{ make: 'Volkswagen', model: 'Golf', year: 2022 }] },
      { fullName: 'Thomas Hall', email: 'tom.hall@example.co.uk', vehicles: [{ make: 'Audi', model: 'A3', year: 2019 }] },
      { fullName: 'Grace Lewis', email: 'grace.lewis@example.co.uk', vehicles: [{ make: 'Nissan', model: 'Qashqai', year: 2023 }] },
      { fullName: 'Jack Robinson', email: 'jack.robinson@example.co.uk', vehicles: [{ make: 'Tesla', model: 'Model 3', year: 2024 }] },
    ],
  },
  {
    companyName: 'Pacific Car Care',
    timezone: 'America/Los_Angeles',
    appointmentAttempts: 25,
    dealerships: [
      {
        name: 'Pacific Car Care – San Jose',
        address: '1500 Stevens Creek Blvd, San Jose, CA',
        bays: 3,
        technicians: { 'Carlos Ramirez': '*', 'Emma Johnson': MECHANIC, 'Ethan Kim': [...ELECTRICS, ...BODY] },
      },
    ],
    customers: [
      { fullName: 'Michael Chen', email: 'michael.chen@example.com', phone: '+1 408 555 0134', vehicles: [{ make: 'Tesla', model: 'Model Y', year: 2023 }] },
      { fullName: 'Sarah Miller', email: 'sarah.miller@example.com', vehicles: [{ make: 'Toyota', model: 'Camry', year: 2020 }] },
      { fullName: 'David Garcia', email: 'david.garcia@example.com', vehicles: [{ make: 'Chevrolet', model: 'Silverado', year: 2019 }, { make: 'Honda', model: 'Civic', year: 2016 }] },
      { fullName: 'Jessica Nguyen', email: 'jessica.nguyen@example.com', vehicles: [{ make: 'Subaru', model: 'Outback', year: 2022 }] },
    ],
  },
];
