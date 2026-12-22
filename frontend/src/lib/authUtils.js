export function getHomePathForRole(role) {
  switch (role) {
    case "student":
      return "/dashboard";
    case "industry":
      return "/industry/dashboard";
    case "admin":
      return "/admin";
    default:
      return "/login";
  }
}
