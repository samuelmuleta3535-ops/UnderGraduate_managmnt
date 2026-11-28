export default function Avatar({ user, size = 36 }) {
  const initials = (user?.full_name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const style = { width: size, height: size, fontSize: size * 0.4 };
  return user?.avatar
    ? <img className="avatar" src={user.avatar} alt={user.full_name} style={style} />
    : <span className="avatar fallback" style={style}>{initials}</span>;
}
