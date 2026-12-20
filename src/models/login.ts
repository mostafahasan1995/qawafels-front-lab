import UserSession from "./user-session";

type LoginMutation = {
  success: boolean;
  message: string;
  data: UserSession;
};

export default LoginMutation;
