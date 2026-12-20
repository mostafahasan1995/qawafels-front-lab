type UserSession = {
  id: number;
  name: string | null;
  email: string | null;
  phone: string;
  email_verified_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  profile_complete: boolean;
  access_token: string;
  token_type: string;
  expires_in: number;
};

export default UserSession;
