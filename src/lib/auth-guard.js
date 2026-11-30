export function canEditDocs(session) {
  return Boolean(session?.user && ["editor", "admin"].includes(session.user.role));
}

export function isAdminUser(session) {
  return Boolean(session?.user && session.user.role === "admin");
}

export function assertCanEdit(session) {
  if (!session?.user) {
    const err = new Error("Unauthorized");
    err.status = 401;
    throw err;
  }
  if (!["editor", "admin"].includes(session.user.role)) {
    const err = new Error("Forbidden");
    err.status = 403;
    throw err;
  }
}

export function assertIsAdmin(session) {
  if (!session?.user) {
    const err = new Error("Unauthorized");
    err.status = 401;
    throw err;
  }
  if (session.user.role !== "admin") {
    const err = new Error("Forbidden");
    err.status = 403;
    throw err;
  }
}
