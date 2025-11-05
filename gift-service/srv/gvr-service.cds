using { my.gvr.db as db } from '../db/schema';

service GvrService @(path:'/gvr') {
  entity ZMMT_GVR_HDR as projection on db.ZMMT_GVR_HDR;
  entity ZMMT_PLANT_DETAILS as projection on db.ZMMT_PLANT_DETAILS;

  // Upload actions
  action bulkUpload(data: array of ZMMT_GVR_HDR) returns String;
  action uploadPlant(data: array of ZMMT_PLANT_DETAILS) returns String;
}
