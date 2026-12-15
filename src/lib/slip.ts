export type Slip = {
  name: string;
  admissionNo: string;
  className: string;
  studentCode?: string;
  parentCode?: string;
};

export type CodesState = { slips: Slip[]; done?: boolean };
