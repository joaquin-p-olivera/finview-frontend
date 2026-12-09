// How the app names the signed-in user: the first name from "Mi perfil" (or
// Google), and the username when there is none.
export const displayFirstName = (user) => {
  const first = user?.first_name?.trim();
  if (first) return first.split(/\s+/)[0];
  return user?.username ? user.username.split(/[\s._-]/)[0] : "";
};

export const displayFullName = (user) => {
  const full = [user?.first_name, user?.last_name].map((s) => s?.trim()).filter(Boolean).join(" ");
  return full || user?.username || "";
};

// For the avatar initials: "Ana María" "Pérez Gómez" -> "Ana Pérez" (AP)
export const initialsName = (user) => {
  const first = displayFirstName(user);
  const last = user?.first_name?.trim() ? user?.last_name?.trim().split(/\s+/)[0] || "" : "";
  return [first, last].filter(Boolean).join(" ");
};
