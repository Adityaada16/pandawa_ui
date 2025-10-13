// icons
import { DatabaseOutlined, UploadOutlined } from '@ant-design/icons';

const bsMenu = {
  id: 'bs',
  title: 'DSBS',
  type: 'group',
  children: [
    {
      id: 'bs-list',
      title: 'Daftar Blok Sensus',
      type: 'item',
      url: '/bs',
      icon: DatabaseOutlined
    },
    {
      id: 'import-bulk',
      title: 'Import Blok Sensus Bulk',
      type: 'item',
      url: '/bs/import',
      icon: UploadOutlined
    }
  ]
};

export default bsMenu;
