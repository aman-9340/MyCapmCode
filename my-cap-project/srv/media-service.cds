using { cuid } from '@sap/cds/common';

service MainService {
  entity UploadSet : cuid {
    Name     : String(100);
    Age      : Integer;
    Job      : String(100);
    Address  : String(200);
    CreatedAt: Timestamp @default: $now;
  }
}
