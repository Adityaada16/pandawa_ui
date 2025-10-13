// icons
import { TeamOutlined, DatabaseOutlined, FormOutlined } from '@ant-design/icons';

const masterDataMenu = {
  id: 'masterData',
  title: 'Manajemen Data Master',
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
      id: 'bs-list',
      title: 'Daftar Blok Sensus',
      type: 'item',
      url: '/bs',
      icon: DatabaseOutlined
    },
    {
      id: 'rt-list',
      title: 'Daftar Rumah Tangga',
      type: 'item',
      url: '/rt',
      icon: FormOutlined
    }
  ]
};

export default masterDataMenu;
