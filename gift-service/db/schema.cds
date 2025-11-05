namespace my.gvr.db;

entity ZMMT_GVR_HDR {
    key ZGVR_NO          : String(10);
    MANDT                : Integer;
    ZGVR_TYP             : String(5);
    WERKS                : String(4);
    ZGVR_CRTD_BY         : String(12);
    ZGVR_CRTD_DAT        : Date;
    ZGVR_CRTD_TIM        : Time;
    ZGVR_CUST_TYP        : String(15);
    ZGVR_EMPLY_ID_NAM    : String(30);
    ZGVR_CUST_MOBL_NO    : Integer64;
    ZGVR_TOTL_GIFT_VALU  : Decimal(13,2);
    ZGVR_CSE_USR_NAM     : String(50);
    ZGVR_MBLNR           : Integer;
    ZGVR_MJAHR           : Integer;
    ZGVR_BUDAT           : Date;
    ZGVR_CI_MBLNR        : Integer;
    ZGVR_CI_MJAHR        : Integer;
    ZGVR_CI_BUDAT        : Date;
    ZGVR_CUST_OTP        : Integer;
    ZGVR_CMT             : String(100);
    ZGVR_CAMPAIGN        : String(20);
    WAERS                : String(5);
    ZGVR_NO_RT           : String(10);
    to_Plant : Association to ZMMT_PLANT_DETAILS on to_Plant.WERKS = $self.WERKS;

}
entity ZMMT_PLANT_DETAILS {
    key WERKS      : String(4);   // Plant code (same key as in HDR)
    PLANT_NAME     : String(50);
    PLANT_DESC     : String(100);
    LOCATION       : String(50);
    COUNTRY        : String(10);
}
