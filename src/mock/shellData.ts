export type UserRole = 'principal' | 'teacher' | 'cashier' | 'parent';
export type CampusId = 'all' | 'main' | 'bole';

export type RouteId =
  | 'designTokens'
  | 'componentInventory'
  | 'dashboard'
  | 'approvals'
  | 'usersRoles'
  | 'students'
  | 'studentProfile'
  | 'attendance'
  | 'results'
  | 'invoices'
  | 'hrPayroll'
  | 'lmsCourses'
  | 'parentPortal'
  | 'inventory'
  | 'transportClinic';

export interface RoleProfile {
  role: UserRole;
  nameEn: string;
  nameAm: string;
  email: string;
  phone: string;
  campuses: ('main' | 'bole')[];
  canViewRestrictedClinicAndSalary: boolean;
}

export interface NavItem {
  id: RouteId;
  labelKey: string;
  groupKey: string;
  roles: UserRole[];
  implementedInMilestone1?: boolean;
  isMenuEntryOnly?: boolean;
}

export interface NotificationItem {
  id: string;
  titleEn: string;
  titleAm: string;
  detailEn: string;
  detailAm: string;
  gregorianDate: string;
  unread: boolean;
  roles: UserRole[];
}

export const ROLE_PROFILES: Record<UserRole, RoleProfile> = {
  principal: {
    role: 'principal',
    nameEn: 'Dr. Dawit Tesfaye',
    nameAm: 'ዶ/ር ዳዊት ተስፋዬ',
    email: 'dawit.tesfaye@selamawit.edu.et',
    phone: '+251 911 245 810',
    campuses: ['main', 'bole'],
    canViewRestrictedClinicAndSalary: true,
  },
  teacher: {
    role: 'teacher',
    nameEn: 'Selam Bekele',
    nameAm: 'ሰላም በቀለ',
    email: 'selam.bekele@selamawit.edu.et',
    phone: '+251 912 604 331',
    campuses: ['main'],
    canViewRestrictedClinicAndSalary: false,
  },
  cashier: {
    role: 'cashier',
    nameEn: 'Abebe Kebede',
    nameAm: 'አበበ ከበደ',
    email: 'abebe.kebede@selamawit.edu.et',
    phone: '+251 911 883 190',
    campuses: ['main', 'bole'],
    canViewRestrictedClinicAndSalary: false,
  },
  parent: {
    role: 'parent',
    nameEn: 'Hanna Girma',
    nameAm: 'ሐና ግርማ',
    email: 'hanna.girma@example.et',
    phone: '+251 913 412 775',
    campuses: ['main'],
    canViewRestrictedClinicAndSalary: false,
  },
};

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'designTokens',
    labelKey: 'nav.items.designTokens',
    groupKey: 'nav.groups.designSystem',
    roles: ['principal', 'teacher', 'cashier', 'parent'],
    implementedInMilestone1: true,
  },
  {
    id: 'componentInventory',
    labelKey: 'nav.items.componentInventory',
    groupKey: 'nav.groups.designSystem',
    roles: ['principal', 'teacher', 'cashier', 'parent'],
    implementedInMilestone1: true,
  },
  {
    id: 'dashboard',
    labelKey: 'nav.items.dashboard',
    groupKey: 'nav.groups.platform',
    roles: ['principal', 'teacher', 'cashier'],
  },
  {
    id: 'approvals',
    labelKey: 'nav.items.approvals',
    groupKey: 'nav.groups.platform',
    roles: ['principal', 'cashier'],
  },
  {
    id: 'usersRoles',
    labelKey: 'nav.items.usersRoles',
    groupKey: 'nav.groups.platform',
    roles: ['principal'],
  },
  {
    id: 'students',
    labelKey: 'nav.items.students',
    groupKey: 'nav.groups.academics',
    roles: ['principal', 'teacher', 'cashier'],
  },
  {
    id: 'studentProfile',
    labelKey: 'nav.items.studentProfile',
    groupKey: 'nav.groups.academics',
    roles: ['principal', 'teacher', 'parent'],
  },
  {
    id: 'attendance',
    labelKey: 'nav.items.attendance',
    groupKey: 'nav.groups.academics',
    roles: ['teacher', 'principal'],
  },
  {
    id: 'results',
    labelKey: 'nav.items.results',
    groupKey: 'nav.groups.academics',
    roles: ['teacher', 'principal'],
  },
  {
    id: 'invoices',
    labelKey: 'nav.items.invoices',
    groupKey: 'nav.groups.finance',
    roles: ['principal', 'cashier', 'parent'],
  },
  {
    id: 'parentPortal',
    labelKey: 'nav.items.parentPortal',
    groupKey: 'nav.groups.portal',
    roles: ['parent'],
  },
  {
    id: 'hrPayroll',
    labelKey: 'nav.items.hrPayroll',
    groupKey: 'nav.groups.hr',
    roles: ['principal'],
    isMenuEntryOnly: true,
  },
  {
    id: 'lmsCourses',
    labelKey: 'nav.items.lmsCourses',
    groupKey: 'nav.groups.lms',
    roles: ['principal', 'teacher'],
    isMenuEntryOnly: true,
  },
  {
    id: 'inventory',
    labelKey: 'nav.items.inventory',
    groupKey: 'nav.groups.inventory',
    roles: ['principal', 'cashier'],
    isMenuEntryOnly: true,
  },
  {
    id: 'transportClinic',
    labelKey: 'nav.items.transportClinic',
    groupKey: 'nav.groups.operations',
    roles: ['principal'],
    isMenuEntryOnly: true,
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    titleEn: 'Fee waiver approval pending',
    titleAm: 'የክፍያ ቅናሽ ጥያቄ ማጽደቅ ይጠብቃል',
    detailEn: 'Bole Campus · Grade 9 sibling discount (ETB 2,400.00)',
    detailAm: 'ቦሌ ካምፓስ · 9ኛ ክፍል የእህት/ወንድም ቅናሽ (2,400.00 ብር)',
    gregorianDate: '2026-10-13',
    unread: true,
    roles: ['principal', 'cashier'],
  },
  {
    id: 'notif-2',
    titleEn: 'Grade 8B morning attendance due',
    titleAm: 'የ8ኛ ለ ክፍል የጠዋት መገኘት መመዝገብ አለበት',
    detailEn: 'Main Campus · Period 1 starts at 08:15',
    detailAm: 'ዋና ካምፓስ · 1ኛ ክፍለ ጊዜ 2:15 ይጀምራል',
    gregorianDate: '2026-10-13',
    unread: true,
    roles: ['teacher', 'principal'],
  },
  {
    id: 'notif-3',
    titleEn: 'Term 1 tuition invoice issued',
    titleAm: 'የ1ኛ ሩብ ዓመት የትምህርት ክፍያ ደረሰኝ ወጥቷል',
    detailEn: 'Student MAIN/2019/000412 · Due Tikimt 15, 2019',
    detailAm: 'ተማሪ MAIN/2019/000412 · የመጨረሻ ቀን ጥቅምት 15, 2019',
    gregorianDate: '2026-10-12',
    unread: true,
    roles: ['parent', 'cashier'],
  },
];

export interface SampleInventoryRow {
  id: string;
  studentNumber: string;
  nameEn: string;
  nameAm: string;
  grade: string;
  balance: number;
  clinicNoteEn: string;
  clinicNoteAm: string;
  status: 'active' | 'pending' | 'overdue';
}

export const SAMPLE_INVENTORY_ROWS: SampleInventoryRow[] = [
  {
    id: 'stu-1',
    studentNumber: 'MAIN/2019/000412',
    nameEn: 'Liya Solomon',
    nameAm: 'ሊያ ሰለሞን',
    grade: '8A',
    balance: 0,
    clinicNoteEn: 'Mild peanut allergy',
    clinicNoteAm: 'ቀላል የለውዝ አለርጂ',
    status: 'active',
  },
  {
    id: 'stu-2',
    studentNumber: 'BOLE/2019/000189',
    nameEn: 'Yonas Tadesse',
    nameAm: 'ዮናስ ታደሰ',
    grade: '10B',
    balance: 3250,
    clinicNoteEn: 'Asthma inhaler on file',
    clinicNoteAm: 'የአስም መተንፈሻ መድኃኒት አለው',
    status: 'overdue',
  },
  {
    id: 'stu-3',
    studentNumber: 'MAIN/2019/000508',
    nameEn: 'Bethelhem Alemu',
    nameAm: 'ቤተልሔም ዓለሙ',
    grade: '6C',
    balance: 1250,
    clinicNoteEn: 'No allergies reported',
    clinicNoteAm: 'ምንም አለርጂ አልተመዘገበም',
    status: 'pending',
  },
];
