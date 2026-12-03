import type { OutboundDetail, OutboundInput, OutboundList, OutboundOrder, OutboundQuery } from '../../api/outbound';

let orders: OutboundOrder[] = [
  { id: '18', no: 'SO202511250018', owner: '星河数码', warehouse: '华东一仓', amount: 12480, items: 4, status: '拣货中', time: '11-25 09:42', wave: 'WV-251125-08' },
  { id: '17', no: 'SO202511250017', owner: '蓝鲸生活', warehouse: '华东一仓', amount: 6920, items: 2, status: '待审核', time: '11-25 09:18', wave: '—' },
  { id: '16', no: 'SO202511250016', owner: '云杉家居', warehouse: '华南二仓', amount: 21300, items: 8, status: '已发货', time: '11-25 08:56', wave: 'WV-251125-06' },
  { id: '15', no: 'SO202511250015', owner: '星河数码', warehouse: '华东一仓', amount: 3860, items: 1, status: '已完成', time: '11-25 08:21', wave: 'WV-251125-05' },
  { id: '14', no: 'SO202511250014', owner: '北斗户外', warehouse: '华北一仓', amount: 8750, items: 5, status: '拣货中', time: '11-25 08:03', wave: 'WV-251125-04' },
  { id: '13', no: 'SO202511250013', owner: '蓝鲸生活', warehouse: '华东一仓', amount: 660, items: 1, status: '草稿', time: '11-25 07:52', wave: '—' },
];

const sampleProducts: Record<string, OutboundDetail['products']> = {
  '18': [
    { sku: 'P-10086', name: '星云 Pro 无线耳机', quantity: 3, bin: 'A-01-03' },
    { sku: 'P-10042', name: '曜石机械键盘', quantity: 1, bin: 'A-02-01' },
  ],
  '17': [{ sku: 'P-10104', name: '便携加湿器', quantity: 2 }],
  '16': [{ sku: 'P-10200', name: '收纳箱', quantity: 8, bin: 'C-03-02' }],
  '15': [{ sku: 'P-10042', name: '曜石机械键盘', quantity: 1, bin: 'A-02-01' }],
  '14': [{ sku: 'P-10224', name: '户外折叠椅', quantity: 5, bin: 'D-02-01' }],
};

function findOrder(id: string) {
  const order = orders.find((item) => item.id === id);
  if (!order) throw new Error('出库单不存在');
  return order;
}

function findDraft(id: string) {
  const order = findOrder(id);
  if (order.status !== '草稿') throw new Error('出库单已提交');
  return order;
}

let sequence = 0;

export const outboundMock = {
  async list({ pageNo, pageSize, keyword, owner, status }: OutboundQuery): Promise<OutboundList> {
    const term = keyword?.trim().toLowerCase();
    const matches = orders.filter((order) =>
      (!term || `${order.no} ${order.owner}`.toLowerCase().includes(term)) &&
      (!owner || order.owner === owner) &&
      (!status || order.status === status),
    );
    const start = (pageNo - 1) * pageSize;
    return { records: matches.slice(start, start + pageSize).map((order) => ({ ...order })), total: matches.length };
  },
  async detail(id: string): Promise<OutboundDetail> {
    return {
      ...findOrder(id),
      products: sampleProducts[id] ?? [],
      packages: id === '16' ? [{ no: 'PKG-251125-089', carrier: '顺丰速运', tracking: 'SF14582091' }] : [],
    };
  },
  async create(data: OutboundInput): Promise<OutboundOrder> {
    const now = new Date();
    const id = `${now.getTime()}-${++sequence}`;
    const time = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeStyle: 'short' }).format(now);
    const order: OutboundOrder = { ...data, id, no: `SO${id}`, time, status: '草稿', wave: '—' };
    orders.unshift(order);
    return { ...order };
  },
  async update(id: string, data: OutboundInput): Promise<OutboundOrder> {
    return { ...Object.assign(findDraft(id), data) };
  },
  async remove(id: string) {
    findDraft(id);
    orders = orders.filter((order) => order.id !== id);
  },
  async submit(id: string): Promise<OutboundOrder> {
    const order = findDraft(id);
    order.status = '待审核';
    return { ...order };
  },
};
