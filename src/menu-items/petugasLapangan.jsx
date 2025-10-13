// icons
import { TeamOutlined, DatabaseOutlined, FormOutlined } from '@ant-design/icons';

const petugasLapanganMenu = {
  id: 'petugasLapangan',
  title: 'Petugas di Lapangan',
  type: 'group',
  children: [
    {
      id: 'pcl-lap',
      title: 'PCL Sedang di Lapangan',
      type: 'item',
      url: '/lapangan/pcl',
      icon: TeamOutlined
    },
    {
      id: 'pml-lap',
      title: 'PML Sedang di Lapangan',
      type: 'item',
      url: '/lapangan/pml',
      icon: DatabaseOutlined
    }
  ]
};

export default petugasLapanganMenu;
