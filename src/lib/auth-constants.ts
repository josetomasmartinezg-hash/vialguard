export type UserRole = "admin" | "supervisor" | "operador" | "cliente";

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrador",
  supervisor: "Supervisor",
  operador: "Operador",
  cliente: "Cliente",
};

export const SESSION_COOKIE = "vg_session";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  organizationId: string;
  organizationName: string;
};
