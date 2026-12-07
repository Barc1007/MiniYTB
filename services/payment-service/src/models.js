const { mongoose } = require('@myt/common').db;

// Các gói dịch vụ mặc định (tự seed vào DB khi collection rỗng để admin có thể thêm/sửa/ẩn)
const DEFAULT_PLANS = [
  {
    _id: 'premium_month', name: 'Premium 1 tháng', amount: 49000, currency: 'VND', days: 30, sortOrder: 1,
    features: ['Xem video chất lượng cao nhất (HD)', 'Tải lên file video lớn hơn', 'Huy hiệu Premium'],
  },
  {
    _id: 'premium_year', name: 'Premium 12 tháng', amount: 490000, currency: 'VND', days: 365, sortOrder: 2,
    features: ['Mọi quyền lợi gói tháng', 'Tiết kiệm ~17%'], badge: 'Tiết kiệm nhất',
  },
];

const planSchema = new mongoose.Schema({
  _id: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 1000 },
  currency: { type: String, default: 'VND' },
  days: { type: Number, required: true, min: 1 },
  features: { type: [String], default: [] },
  badge: { type: String, default: '', trim: true },
  isActive: { type: Boolean, default: true, index: true },
  sortOrder: { type: Number, default: 0 },
}, { timestamps: true });

planSchema.methods.toClient = function toClient() {
  return {
    id: this._id,
    name: this.name,
    amount: this.amount,
    currency: this.currency,
    days: this.days,
    features: this.features,
    badge: this.badge || '',
    isActive: this.isActive,
    sortOrder: this.sortOrder,
  };
};

const orderSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  userName: String,
  planId: { type: String, required: true },
  planName: String,
  amount: { type: Number, required: true },
  currency: { type: String, default: 'VND' },
  days: Number,
  provider: { type: String, enum: ['mock', 'vnpay'], required: true },
  status: { type: String, enum: ['pending', 'paid', 'failed', 'cancelled', 'refunded'], default: 'pending', index: true },
  providerTxnId: String,
  providerResponse: mongoose.Schema.Types.Mixed,
  paidAt: Date,
  refundedAt: Date,
  refundReason: String,
  subscriptionExpiresAt: Date,
  expiresAt: { type: Date, default: () => new Date(Date.now() + 15 * 60 * 1000) }, // đơn hết hạn sau 15 phút
}, { timestamps: true });
orderSchema.index({ createdAt: -1 });

orderSchema.methods.toClient = function toClient() {
  return {
    id: this._id.toString(),
    planId: this.planId,
    planName: this.planName,
    amount: this.amount,
    currency: this.currency,
    provider: this.provider,
    status: this.status,
    paidAt: this.paidAt,
    refundedAt: this.refundedAt,
    refundReason: this.refundReason,
    subscriptionExpiresAt: this.subscriptionExpiresAt,
    createdAt: this.createdAt,
    userId: this.userId,
    userName: this.userName,
  };
};

// Nguồn dữ liệu gốc về thời hạn Premium của từng user
const subscriptionSchema = new mongoose.Schema({
  _id: String, // userId
  plan: { type: String, default: 'premium' },
  expiresAt: Date,
}, { timestamps: true });

const Plan = mongoose.model('Plan', planSchema);

async function seedPlans() {
  if ((await Plan.countDocuments()) > 0) return;
  await Plan.insertMany(DEFAULT_PLANS);
  console.log('💎 Đã khởi tạo các gói Premium mặc định');
}

module.exports = {
  DEFAULT_PLANS,
  Plan,
  seedPlans,
  Order: mongoose.model('Order', orderSchema),
  Subscription: mongoose.model('Subscription', subscriptionSchema),
};
