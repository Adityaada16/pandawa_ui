// icons
import { TeamOutlined, UserAddOutlined } from '@ant-design/icons';

const petugasMenu = {
  id: 'petugas',
  title: 'Petugas',
  type: 'group',
  children: [
    {
      id: 'petugas-list',
      title: 'Daftar Petugas',
      type: 'item',
      url: '/petugas',
      icon: TeamOutlined
    },
    {
      id: 'import-bulk',
      title: 'Import Petugas Bulk',
      type: 'item',
      url: '/petugas/import', // Menambah menu untuk import bulk
      icon: UserAddOutlined
    }
  ]
};

export default petugasMenu;
