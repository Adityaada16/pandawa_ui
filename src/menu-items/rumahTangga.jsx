// icons
import { FormOutlined } from '@ant-design/icons';

const rtMenu = {
  id: 'rt',
  title: 'DSRT',
  type: 'group',
  children: [
    {
      id: 'rt-list',
      title: 'Daftar Rumah Tangga',
      type: 'item',
      url: '/rt',
      icon: FormOutlined
    }
  ]
};

export default rtMenu;
