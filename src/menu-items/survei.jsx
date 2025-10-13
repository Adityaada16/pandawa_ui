// icons
import { FormOutlined } from '@ant-design/icons';

const surveiMenu = {
  id: 'survei',
  title: 'Survei',
  type: 'group',
  children: [
    {
      id: 'survei-list',
      title: 'Daftar Survei',
      type: 'item',
      url: '/survei',
      icon: FormOutlined
    }
  ]
};

export default surveiMenu;
