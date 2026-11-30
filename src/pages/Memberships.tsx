import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, CheckCircle2, Crown } from 'lucide-react';
import { MembershipPlan, PlatformSettings } from '../types';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { useToast } from '../components/common/Toast';

export const Memberships: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>({});
  const [loading, setLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  // Checkout modal
  const [selectedPlan, setSelectedPlan] = useState<MembershipPlan | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'bKash' | 'Nagad'>('bKash');
  const [senderPhone, setSenderPhone] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.getMemberships().catch(() => ({ success: false, plans: [] })),
      api.getSettings().catch(() => ({ success: false, settings: {} })),
    ]).then(([mRes, sRes]) => {
      if (mRes.success && Array.isArray(mRes.plans)) setPlans(mRes.plans);
      if (sRes.success && sRes.settings) setSettings(sRes.settings);
      setLoading(false);
    });
  }, []);

  const handleSelectPlan = (plan: MembershipPlan) => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent('/memberships')}`);
      return;
    }
    setSelectedPlan(plan);
    setSenderPhone(user?.phone || '');
    setTransactionId('');
    setSubmittedSuccess(false);
    setErrorMsg(null);
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await api.subscribeMembership({
        plan_id: selectedPlan.id,
        billing_cycle: billingCycle,
        payment_method: paymentMethod,
        sender_phone: senderPhone.trim(),
        transaction_id: transactionId.trim(),
      });
      if (res.success) {
        setSubmittedSuccess(true);
        showToast(res.message || 'Membership request submitted!', 'success');
      } else {
        setErrorMsg(res.message || 'Failed to submit membership request.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Server error.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedAmount = selectedPlan
    ? billingCycle === 'yearly'
      ? selectedPlan.yearly_price
      : selectedPlan.monthly_price
    : 0;

  const paymentNumber =
    paymentMethod === 'bKash'
      ? settings.bkash_number || '01700-000000'
      : settings.nagad_number || '01800-000000';

  return (
    <div className="flex-1 bg-[#F8F8F8] py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex p-3 rounded-2xl bg-red-50 text-[#D62828] border border-red-200">
            <Crown className="w-8 h-8" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#171717] tracking-tight">
            Flexible Membership Plans
          </h1>
          <p className="text-neutral-600 text-sm sm:text-base">
            Unlock full access to published courses, downloadable project resources, and verified completion certificates.
          </p>

          <div className="inline-flex items-center p-1 bg-neutral-200/80 rounded-full mt-4">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-5 py-2 text-xs font-bold rounded-full transition-all ${billingCycle === 'monthly' ? 'bg-white text-[#171717] shadow-sm' : 'text-neutral-600'
                }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`px-5 py-2 text-xs font-bold rounded-full transition-all flex items-center gap-1.5 ${billingCycle === 'yearly' ? 'bg-white text-[#171717] shadow-sm' : 'text-neutral-600'
                }`}
            >
              <span>Annual Billing</span>
              <span className="text-[10px] bg-red-100 text-[#D62828] px-1.5 py-0.5 rounded font-extrabold">
                Save
              </span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-[#D62828] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch max-w-6xl mx-auto">
            {plans.map((plan) => {
              const price = billingCycle === 'monthly' ? plan.monthly_price : plan.yearly_price;
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-8 flex flex-col justify-between border transition-all ${plan.is_popular
                    ? 'bg-[#171717] text-white border-[#171717] shadow-xl'
                    : 'bg-white text-[#171717] border-neutral-200 shadow-sm'
                    }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-bold">{plan.name}</h2>
                      {plan.is_popular && (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#D62828] text-white">
                          Most Popular
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-extrabold">
                        {price === 0 ? 'Free' : `৳${price.toLocaleString('en-US')}`}
                      </span>
                      {price > 0 && (
                        <span className={`text-xs ${plan.is_popular ? 'text-neutral-400' : 'text-neutral-500'}`}>
                          /{billingCycle === 'monthly' ? 'month' : 'year'}
                        </span>
                      )}
                    </div>

                    <p className={`text-sm ${plan.is_popular ? 'text-neutral-300' : 'text-neutral-600'}`}>
                      {plan.description}
                    </p>

                    <ul className="space-y-2.5 pt-2">
                      {plan.benefits.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm">
                          <Check className="w-4 h-4 text-[#D62828] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => handleSelectPlan(plan)}
                    className={`mt-8 w-full justify-center ${plan.is_popular
                      ? 'bg-[#D62828] hover:bg-[#b81f1f]'
                      : 'bg-[#171717] hover:bg-[#D62828]'
                      }`}
                  >
                    {price === 0 ? 'Activate Free Tier' : `Subscribe to ${plan.name}`}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        isOpen={!!selectedPlan}
        onClose={() => setSelectedPlan(null)}
        title={selectedPlan ? `Subscribe: ${selectedPlan.name}` : ''}
        subtitle={
          selectedAmount === 0
            ? 'Instant Free Tier Activation'
            : `${billingCycle === 'yearly' ? 'Annual' : 'Monthly'} Plan • ৳${selectedAmount.toLocaleString('en-US')}`
        }
      >
        {submittedSuccess ? (
          <div className="text-center space-y-4 py-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h4 className="text-lg font-bold text-[#171717]">Membership Request Received</h4>
            <p className="text-sm text-neutral-600">
              {selectedAmount === 0
                ? 'Your free tier access is now active.'
                : 'Your payment is Under Review. Admin verification will activate your membership shortly.'}
            </p>
            <Button variant="primary" onClick={() => navigate('/dashboard')}>
              Go to Student Dashboard
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubscribe} className="space-y-4">
            {selectedAmount > 0 && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {(['bKash', 'Nagad'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`py-2.5 rounded-xl border text-sm font-bold ${paymentMethod === m
                        ? 'border-[#D62828] bg-red-50 text-[#D62828]'
                        : 'border-neutral-200 bg-white text-neutral-700'
                        }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Send <strong>৳{selectedAmount.toLocaleString('en-US')}</strong> to{' '}
                  <strong className="font-mono">{paymentNumber}</strong> ({paymentMethod} Personal) and enter your details below.
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#171717]">Sender Phone</label>
                  <input
                    type="text"
                    required
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 focus:outline-none focus:border-[#D62828]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#171717]">Transaction ID (TrxID)</label>
                  <input
                    type="text"
                    required
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="e.g. 9K7A2B1C4D"
                    className="w-full px-3.5 py-2.5 text-sm font-mono uppercase rounded-xl border border-neutral-200 focus:outline-none focus:border-[#D62828]"
                  />
                </div>
              </>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" isLoading={submitting} className="w-full justify-center">
              {selectedAmount === 0 ? 'Confirm Free Plan' : 'Submit Payment Details'}
            </Button>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default Memberships;
