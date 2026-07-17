export interface UpstoxProfileData {
  email: string;
  exchanges: string[];
  products: string[];
  broker: string;
  user_id: string;
  user_name: string;
  order_types: string[];
  user_type: string;
  poa: boolean;
  ddpi: boolean;
  is_active: boolean;
}

export interface UpstoxProfileResponse {
  status: string;
  data: UpstoxProfileData;
}
