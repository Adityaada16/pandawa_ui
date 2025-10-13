export const ROLE_MAP = {
  1: 'Admin Provinsi',
  2: 'Admin Kabupaten/Kota',
  3: 'PCL',
  4: 'PML',
  5: 'Pengolahan'
};

export function getRoleName(user) {
  if (!user) return '';
  const raw = user.role_name ?? user.role ?? user.id_role;
  if (typeof raw === 'string') return raw;
  if (typeof raw === 'number') return ROLE_MAP[raw] || `Role ${raw}`;
  return '';
}
