import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Dumbbell, Loader2, CheckCircle2, ArrowLeft } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../utils/format';

export function RegisterPage() {
  const navigate = useNavigate();
  const { loginWithToken } = useAuth();
  const { toast } = useToast();
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    gender: 'MALE',
    planId: '',
    fitnessGoal: 'GENERAL_FITNESS',
    paymentMethod: 'UPI',
    couponCode: '',
    referralCode: '',
  });

  useEffect(() => {
    api('/api/auth/register-options').then((d: any) => {
      setPlans(d.plans || []);
      setForm((f) => ({
        ...f,
        planId: d.plans?.[0]?.id || '',
      }));
    });
  }, []);

  const selectedPlan = plans.find((p) => p.id === form.planId);
  const baseAmt = selectedPlan ? selectedPlan.price + selectedPlan.admissionFee : 0;
  const gstAmt = selectedPlan ? (baseAmt * selectedPlan.gstPercent) / 100 : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api<any>('/api/auth/register', { method: 'POST', body: JSON.stringify(form) });
      loginWithToken(res.token, res.user);
      toast(`Welcome to IronPulse! Your Member ID is ${res.memberCode}`, 'success');
      navigate('/portal');
    } catch (err: any) {
      toast(err.message || 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-white py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Sign In
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shadow-glow">
            <Dumbbell className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">Online Membership Registration</h1>
            <p className="text-sm text-zinc-400">Pick your plan to activate your QR membership card instantly.</p>
          </div>
        </div>

        <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card !bg-[#121216] !border-zinc-800 p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Full Name *</label>
                <input required className="input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </div>
              <div>
                <label className="label">Phone Number *</label>
                <input required className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98..." />
              </div>
              <div>
                <label className="label">Email *</label>
                <input required type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label className="label">Create Password *</label>
                <input required type="password" minLength={6} className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
              <div>
                <label className="label">Gender</label>
                <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <label className="label">Fitness Goal</label>
                <select className="input" value={form.fitnessGoal} onChange={(e) => setForm({ ...form, fitnessGoal: e.target.value })}>
                  <option value="GENERAL_FITNESS">General Fitness</option>
                  <option value="WEIGHT_LOSS">Weight Loss</option>
                  <option value="MUSCLE_GAIN">Muscle Gain</option>
                  <option value="STRENGTH">Strength</option>
                  <option value="ENDURANCE">Endurance</option>
                </select>
              </div>
              <div>
                <label className="label">Payment Method</label>
                <select className="input" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                  <option value="UPI">UPI (GPay / PhonePe)</option>
                  <option value="CARD">Debit / Credit Card</option>
                  <option value="ONLINE">Net Banking</option>
                </select>
              </div>
              <div>
                <label className="label">Coupon Code (Optional)</label>
                <input className="input" placeholder="e.g. PULSE20" value={form.couponCode} onChange={(e) => setForm({ ...form, couponCode: e.target.value })} />
              </div>
              <div>
                <label className="label">Referral Code (Optional)</label>
                <input className="input" placeholder="Friend's code" value={form.referralCode} onChange={(e) => setForm({ ...form, referralCode: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="label">Choose Membership Plan *</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                {plans.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setForm({ ...form, planId: p.id })}
                    className={`text-left p-4 rounded-xl border transition ${
                      form.planId === p.id
                        ? 'border-red-500 bg-red-500/10'
                        : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <p className="font-bold text-sm">{p.name}</p>
                      {form.planId === p.id && <CheckCircle2 className="w-4 h-4 text-red-500" />}
                    </div>
                    <p className="text-xl font-extrabold text-red-400 mt-1">{formatINR(p.price)}</p>
                    <p className="text-xs text-zinc-400">{p.durationDays} days • +{p.gstPercent}% GST</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card !bg-[#121216] !border-zinc-800 p-6 h-fit space-y-4">
            <h3 className="font-bold text-lg">Order Summary</h3>
            {selectedPlan ? (
              <>
                <div className="space-y-2 text-sm border-b border-zinc-800 pb-4">
                  <div className="flex justify-between">
                    <span className="text-zinc-400">{selectedPlan.name}</span>
                    <span>{formatINR(selectedPlan.price)}</span>
                  </div>
                  {selectedPlan.admissionFee > 0 && (
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Admission Fee</span>
                      <span>{formatINR(selectedPlan.admissionFee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-zinc-400">GST ({selectedPlan.gstPercent}%)</span>
                    <span>{formatINR(gstAmt)}</span>
                  </div>
                </div>
                <div className="flex justify-between text-lg font-extrabold">
                  <span>Payable Now</span>
                  <span className="text-red-400">{formatINR(baseAmt + gstAmt)}</span>
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full !py-3">
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Complete Registration
                </button>
              </>
            ) : (
              <p className="text-xs text-zinc-400">Select a plan to view pricing.</p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
