// icons
import { TeamOutlined, DatabaseOutlined, FormOutlined } from '@ant-design/icons';

const riwayatPetugasMenu = {
  id: 'riwayatPetugas',
  title: 'Riwayat Petugas di Lapangan',
  type: 'group',
  children: [
    {
      id: 'pcl-lap',
      title: 'Riwayat PCL di Lapangan',
      type: 'item',
      url: '/riwayat/pcl',
      icon: TeamOutlined
    },
    {
      id: 'pml-lap',
      title: 'Riwayat PML di Lapangan',
      type: 'item',
      url: '/riwayat/pml',
      icon: DatabaseOutlined
    }
  ]
};

export default riwayatPetugasMenu;
