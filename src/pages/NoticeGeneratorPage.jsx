import { useEffect, useState } from 'react';
import { FileText, Download, CheckCircle2, AlertTriangle, ChevronRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiRequest, useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const NOTICE_TYPES = [
  { id: 'consumer', labelEn: 'Consumer Complaint', labelHi: 'उपभोक्ता शिकायत' },
  { id: 'cheque', labelEn: 'Cheque Bounce (NI Act 138)', labelHi: 'चेक बाउंस' },
  { id: 'employer', labelEn: 'Against Employer', labelHi: 'नियोक्ता के विरुद्ध' },
  { id: 'landlord', labelEn: 'Landlord Deposit Dispute', labelHi: 'मकान मालिक विवाद' },
  { id: 'rti', labelEn: 'RTI Application', labelHi: 'RTI आवेदन' },
  { id: 'harassment', labelEn: 'Harassment Notice', labelHi: 'उत्पीड़न नोटिस' },
];

const CATEGORY_LABELS = {
  rental_deposit: 'Rental Deposit Refund',
  consumer_refund: 'Consumer Product Complaint',
  unpaid_salary: 'Unpaid Salary',
};

const STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu',
  'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

const STEPS = [
  { num: 1, labelEn: 'Notice Type', labelHi: 'नोटिस प्रकार' },
  { num: 2, labelEn: 'Your Details', labelHi: 'आपकी जानकारी' },
  { num: 3, labelEn: 'Respondent', labelHi: 'प्रतिवादी' },
  { num: 4, labelEn: 'Grievance', labelHi: 'शिकायत विवरण' },
  { num: 5, labelEn: 'Preview & Download', labelHi: 'पूर्वावलोकन और डाउनलोड' },
];

function StepIndicator({ current }) {
  return (
    <div className="flex items-center mb-8">
      {STEPS.map((step, idx) => (
        <div key={step.num} className="flex items-center flex-1">
          <div className="flex flex-col items-center flex-shrink-0">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
              step.num < current ? 'bg-green-500 text-white' :
              step.num === current ? 'bg-navy-700 text-white ring-2 ring-navy-300' :
              'bg-gray-200 text-gray-400'
            }`}>
              {step.num < current ? <CheckCircle2 className="w-5 h-5" /> : step.num}
            </div>
            <div className="text-center mt-1 hidden sm:block">
              <p className={`text-[10px] font-medium ${step.num === current ? 'text-navy-700' : 'text-gray-400'}`}>
                {step.labelEn}
              </p>
              <p className={`text-[9px] font-hindi ${step.num === current ? 'text-navy-500' : 'text-gray-300'}`}>
                {step.labelHi}
              </p>
            </div>
          </div>
          {idx < STEPS.length - 1 && (
            <div className={`flex-1 h-0.5 mx-1 mt-[-16px] transition-all ${step.num < current ? 'bg-green-400' : 'bg-gray-200'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

function formatNoticeAmount(amount) {
  const match = /^(\d+)(\.\d+)?$/.exec(amount);
  if (!match) return amount;
  return `${new Intl.NumberFormat('en-IN').format(BigInt(match[1]))}${match[2] || ''}`;
}

function NoticePreview({ data }) {
  const { lang } = useLanguage();
  const hindi = lang === 'hi';
  const type = NOTICE_TYPES.find(({ id }) => id === data.noticeType);
  const today = new Date().toLocaleDateString(hindi ? 'hi-IN' : 'en-IN', {
    day: '2-digit', month: 'long', year: 'numeric',
  });
  const subject = data.wording?.subject || (hindi ? type?.labelHi : type?.labelEn);
  const facts = (data.wording
    ? [data.wording.background]
    : [data.grievanceDetails, data.clarification])
    .flatMap((text) => text?.split(/\n\s*\n/) || [])
    .map((text) => text.trim())
    .filter(Boolean);
  const demand = data.wording?.request ?? data.demand;

  return (
    <article className="notice-sheet" id="notice-preview" lang={lang}>
      <header className="notice-letterhead">
        <p className="notice-sender-name">{data.senderName}</p>
        <p className="whitespace-pre-line">{data.senderAddress}</p>
        <p>{[data.senderCity, data.senderState].filter(Boolean).join(', ')}</p>
        {(data.senderPhone || data.senderEmail) && (
          <p>{[data.senderPhone, data.senderEmail].filter(Boolean).join(' · ')}</p>
        )}
      </header>

      <h3 className="notice-title">{hindi ? 'कानूनी नोटिस' : 'Legal Notice'}</h3>
      <p className="mb-5 font-bold italic">{hindi ? 'दिनांक' : 'Dated'}: {today}</p>

      <div className="mb-6 break-inside-avoid">
        <p className="mb-2 font-bold">{hindi ? 'प्रति,' : 'To,'}</p>
        <div className="pl-5">
          <p className="font-bold">{data.respondentName}</p>
          {data.respondentDesignation && <p>{data.respondentDesignation}</p>}
          <p className="whitespace-pre-line">{data.respondentAddress}</p>
        </div>
      </div>

      <p className="mb-5 font-bold break-after-avoid-page">{hindi ? 'विषय' : 'Subject'}: {subject}</p>
      <p className="mb-3">{hindi ? 'महोदय / महोदया,' : 'Dear Sir / Madam,'}</p>
      <p className="mb-4">{hindi
        ? 'मैं निम्नलिखित मामले के संबंध में आपको यह कानूनी नोटिस देता/देती हूँ।'
        : 'I hereby issue this legal notice in respect of the matter set out below.'}</p>

      <ol className="notice-clauses">
        {facts.map((fact, index) => <li key={index}>{fact}</li>)}
        {data.amount && (
          <li>{hindi
            ? `इस मामले से संबंधित राशि ₹${formatNoticeAmount(data.amount)} है।`
            : `The amount involved in this matter is ₹${formatNoticeAmount(data.amount)}.`}</li>
        )}
        {demand && <li>{demand}</li>}
        <li>{hindi
          ? 'कृपया इस नोटिस का लिखित जवाब ऊपर दिए गए संपर्क विवरण पर भेजें।'
          : 'Please send your written response to me using the contact details stated above.'}</li>
      </ol>

      <div className="mt-8 break-inside-avoid">
        <p>{hindi ? 'भवदीय,' : 'Yours faithfully,'}</p>
        <div className="mb-2 h-8 w-44 border-b border-gray-600" />
        <p className="font-bold">{data.senderName}</p>
        <p>{hindi ? 'प्रेषक' : 'Sender'}</p>
      </div>
    </article>
  );
}

const EMPTY_DRAFT = {
  noticeType: '',
  senderName: '', senderPhone: '', senderEmail: '', senderAddress: '', senderCity: '', senderState: '',
  respondentName: '', respondentAddress: '', respondentDesignation: '',
  grievanceDetails: '', demand: '', amount: '', clarification: '', wording: null,
};

function InputField({ label, labelHi, field, type = 'text', placeholder, required, value, onChange }) {
  return (
    <div>
      <label htmlFor={field} className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
        <span className="hindi-label">{labelHi}</span>
      </label>
      <input
        id={field}
        type={type}
        value={value}
        onChange={(event) => onChange(field, event.target.value)}
        placeholder={placeholder}
        className="input-field"
        aria-required={required}
      />
    </div>
  );
}

export default function NoticeGeneratorPage() {
  const [params] = useSearchParams();
  const draftId = params.get('draft');
  const { user, checking, error, token, logout } = useAuth();
  const [loaded, setLoaded] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!draftId || !user || !/^[1-9]\d{0,9}$/.test(draftId)) return;
    const controller = new AbortController();
    apiRequest(`/cases/${draftId}/notice-draft`, { token, signal: controller.signal })
      .then((draft) => {
        if (!controller.signal.aborted) setLoaded({ draftId, token, draft });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.status === 401) logout();
        else setLoadError({ draftId, token, message: error.message });
      });
    return () => controller.abort();
  }, [draftId, user, token, logout, attempt]);

  if (!draftId) return <NoticeEditor key="new" />;
  if (checking) return <p className="p-8 text-center" role="status">Checking your session…</p>;
  if (error || !user) {
    return <p className="p-8 text-center"><Link to="/login" className="btn-primary">Sign in to open your draft</Link></p>;
  }
  if (!/^[1-9]\d{0,9}$/.test(draftId)) {
    return <p role="alert" className="p-8 text-center">Notice draft not found.</p>;
  }
  if (loadError?.draftId === draftId && loadError.token === token) {
    return (
      <div className="p-8 text-center">
        <p role="alert">{loadError.message}</p>
        <button className="btn-outline m-2" onClick={() => {
          setLoadError(null);
          setAttempt((previous) => previous + 1);
        }}>Retry</button>
        <Link to="/dashboard" className="btn-outline m-2">My Cases</Link>
      </div>
    );
  }
  if (loaded?.draftId !== draftId || loaded.token !== token) {
    return <p className="p-8 text-center" role="status">Loading your draft…</p>;
  }
  return <NoticeEditor key={draftId} initialCaseId={draftId} initialDraft={loaded.draft} />;
}

function NoticeEditor({ initialCaseId, initialDraft }) {
  const { user, token, logout } = useAuth();
  const { lang } = useLanguage();
  const { step: initialStep = 1, ...initialData } = initialDraft || EMPTY_DRAFT;
  const [step, setStep] = useState(initialStep);
  const [data, setData] = useState(initialData);
  const [caseId, setCaseId] = useState(initialCaseId);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);

  const [analysis, setAnalysis] = useState(null);
  const [agentAction, setAgentAction] = useState('');
  const [agentError, setAgentError] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const wordingIncomplete = data.wording && (!data.wording.subject.trim() || !data.wording.request.trim());

  function update(field, value) {
    setSaveMessage(null);
    const resetsCategory = ['noticeType', 'grievanceDetails', 'clarification'].includes(field);
    const resetsWording = resetsCategory || ['demand', 'amount'].includes(field);
    if (resetsCategory) {
      setAnalysis((previous) => field === 'clarification' && previous?.needs_clarification ? previous : null);
    }
    if (resetsWording) {
      setConfirmed(false);
      setAgentError('');
    }
    setData((previous) => ({
      ...previous,
      [field]: value,
      ...(resetsWording ? { wording: null } : {}),
      ...(['noticeType', 'grievanceDetails'].includes(field) ? { clarification: '' } : {}),
    }));
  }

  async function analyzeNotice() {
    if (agentAction) return;
    setAgentAction('analyze');
    setAgentError('');
    setConfirmed(false);
    try {
      const result = await apiRequest('/notices/analyze', {
        body: {
          description: data.grievanceDetails,
          clarification: data.clarification?.trim() || null,
          notice_type: data.noticeType,
          language: lang,
        },
      });
      setAnalysis(result);
    } catch (error) {
      setAgentError(error.message);
    } finally {
      setAgentAction('');
    }
  }

  async function generateNotice() {
    if (agentAction || !confirmed || !user || !analysis?.category) return;
    setAgentAction('generate');
    setAgentError('');
    try {
      const wording = await apiRequest('/notices/generate', {
        token,
        body: {
          category: analysis.category,
          description: data.grievanceDetails,
          clarification: data.clarification || '',
          demand: data.demand,
          amount: data.amount,
          language: lang,
          confirmed: true,
          provider: analysis.provider,
        },
      });
      update('wording', wording);
      setStep(5);
    } catch (error) {
      if (error.status === 401) logout();
      setAgentError(error.status === 401 ? 'Your session expired. Sign in again.' : error.message);
    } finally {
      setAgentAction('');
    }
  }

  async function saveDraft() {
    if (!user || !data.noticeType || saving || wordingIncomplete) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const path = caseId ? `/cases/${caseId}/notice-draft` : '/cases/notice-drafts';
      const result = await apiRequest(path, {
        token,
        method: caseId ? 'PUT' : 'POST',
        body: { ...data, step },
      });
      setCaseId(result.case_id);
      setSaveMessage({ text: 'Draft saved.' });
    } catch (error) {
      if (error.status === 401) logout();
      setSaveMessage({ error: true, text: error.status === 401 ? 'Your session expired. Sign in again.' : error.message });
    } finally {
      setSaving(false);
    }
  }

  function startOver() {
    setStep(1);
    setData(EMPTY_DRAFT);
    setCaseId(undefined);
    setAnalysis(null);
    setAgentError('');
    setConfirmed(false);
    setSaveMessage(null);
  }

  const canProceed = () => {
    if (step === 1) return !!data.noticeType;
    if (step === 2) return [data.senderName, data.senderPhone, data.senderAddress, data.senderCity, data.senderState].every((value) => value.trim());
    if (step === 3) return data.respondentName.trim() && data.respondentAddress.trim();
    if (step === 4) return Boolean(data.grievanceDetails.trim());
    return true;
  };

  const handleDownload = () => {
    window.print();
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="bg-navy-700 px-4 py-10">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-saffron-400 rounded-xl flex items-center justify-center">
              <FileText className="w-5 h-5 text-navy-700" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Legal Notice Generator</h1>
              <p className="text-saffron-300 text-xs font-hindi">कानूनी नोटिस जनरेटर</p>
            </div>
          </div>
          <p className="text-gray-300 text-sm mt-3">
            Generate a professional legal notice in minutes. Fill in the details and download as PDF.
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        {/* Disclaimer */}
        <div className="disclaimer-bar mb-8">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <p>This is AI-assisted and for informational purposes only. It does not constitute legal advice. Please have a lawyer review this notice before sending. <span className="font-hindi">यह कानूनी सलाह नहीं है।</span></p>
        </div>

        {/* Step indicator */}
        <StepIndicator current={step} />

        {/* Step content */}
        <fieldset disabled={saving || Boolean(agentAction)} className="card min-w-0 p-6 md:p-8">
          {/* Step 1: Notice Type */}
          {step === 1 && (
            <div>
              <h2 className="font-bold text-navy-700 text-lg mb-1">Select Notice Type</h2>
              <p className="text-gray-400 text-xs font-hindi mb-6">नोटिस का प्रकार चुनें</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {NOTICE_TYPES.map((type) => (
                  <button
                    key={type.id}
                    onClick={() => update('noticeType', type.id)}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      data.noticeType === type.id
                        ? 'border-navy-700 bg-navy-50'
                        : 'border-gray-200 hover:border-navy-300 hover:bg-gray-50'
                    }`}
                    aria-pressed={data.noticeType === type.id}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${
                        data.noticeType === type.id ? 'border-navy-700 bg-navy-700' : 'border-gray-300'
                      }`}>
                        {data.noticeType === type.id && <div className="w-2 h-2 bg-white rounded-full" />}
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-gray-800">{type.labelEn}</p>
                        <p className="text-xs text-gray-400 font-hindi">{type.labelHi}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Your Details */}
          {step === 2 && (
            <div>
              <h2 className="font-bold text-navy-700 text-lg mb-1">Your Details</h2>
              <p className="text-gray-400 text-xs font-hindi mb-6">आपकी जानकारी (नोटिस भेजने वाला)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <InputField label="Full Name" labelHi="पूरा नाम" field="senderName" value={data.senderName} onChange={update} placeholder="Rahul Kumar" required />
                <InputField label="Phone Number" labelHi="फोन नंबर" field="senderPhone" value={data.senderPhone} onChange={update} type="tel" placeholder="+91 98765 43210" required />
                <InputField label="Email Address" labelHi="ईमेल पता" field="senderEmail" value={data.senderEmail} onChange={update} type="email" placeholder="rahul@example.com" />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    State <span className="text-red-500">*</span>
                    <span className="hindi-label">राज्य</span>
                  </label>
                  <select value={data.senderState} onChange={(e) => update('senderState', e.target.value)} className="select-field">
                    <option value="">Select state / राज्य चुनें</option>
                    {STATES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <InputField label="City" labelHi="शहर" field="senderCity" value={data.senderCity} onChange={update} placeholder="New Delhi" required />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Address <span className="text-red-500">*</span>
                    <span className="hindi-label">पूरा पता</span>
                  </label>
                  <textarea
                    value={data.senderAddress}
                    onChange={(e) => update('senderAddress', e.target.value)}
                    rows={3}
                    placeholder="House/Flat no., Street, Area..."
                    className="input-field resize-none"
                    aria-label="Your full address"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Respondent */}
          {step === 3 && (
            <div>
              <h2 className="font-bold text-navy-700 text-lg mb-1">Respondent Details</h2>
              <p className="text-gray-400 text-xs font-hindi mb-6">प्रतिवादी की जानकारी (जिसे नोटिस भेजना है)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <InputField label="Name / Company Name" labelHi="नाम / कंपनी का नाम" field="respondentName" value={data.respondentName} onChange={update} placeholder="ABC Electronics Pvt. Ltd." required />
                <InputField label="Designation / Role" labelHi="पद / भूमिका" field="respondentDesignation" value={data.respondentDesignation} onChange={update} placeholder="Manager / Company / Employer" />
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Address <span className="text-red-500">*</span>
                    <span className="hindi-label">पूरा पता</span>
                  </label>
                  <textarea
                    value={data.respondentAddress}
                    onChange={(e) => update('respondentAddress', e.target.value)}
                    rows={3}
                    placeholder="Respondent's full address..."
                    className="input-field resize-none"
                    aria-label="Respondent full address"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Grievance */}
          {step === 4 && (
            <div>
              <h2 className="font-bold text-navy-700 text-lg mb-1">Grievance Details</h2>
              <p className="text-gray-400 text-xs font-hindi mb-6">शिकायत विवरण — क्या हुआ और आप क्या चाहते हैं</p>
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Describe the Issue in Detail <span className="text-red-500">*</span>
                    <span className="hindi-label">समस्या का विस्तृत विवरण लिखें</span>
                  </label>
                  <textarea
                    value={data.grievanceDetails}
                    onChange={(e) => update('grievanceDetails', e.target.value)}
                    rows={4}
                    maxLength={4000}
                    placeholder="For example, refund of security deposit"
                    className="input-field resize-none"
                    aria-label="Grievance details"
                  />
                  <p className="text-xs text-gray-500 mt-1">A short description is enough to start.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    What You Demand <span className="hindi-label">आप क्या मांगते हैं</span>
                  </label>
                  <input
                    type="text"
                    value={data.demand}
                    onChange={(e) => update('demand', e.target.value)}
                    placeholder="e.g., Replace the product / Refund ₹15,000 / Pay pending salary"
                    className="input-field"
                    aria-label="Your demand"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Amount Involved (if any) <span className="hindi-label">शामिल राशि (यदि हो)</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">₹</span>
                    <input
                      type="number"
                      value={data.amount}
                      onChange={(e) => update('amount', e.target.value)}
                      placeholder="15000"
                      className="input-field pl-8"
                      aria-label="Amount involved"
                    />
                  </div>
                </div>
                <section className="rounded-xl border border-navy-100 bg-navy-50 p-4">
                  <h3 className="font-semibold text-navy-700">AI-assisted drafting</h3>
                  <button
                    type="button"
                    className="btn-secondary mt-3 text-sm disabled:opacity-50"
                    onClick={analyzeNotice}
                    disabled={!data.grievanceDetails.trim() || data.grievanceDetails.trim().length > 4000}
                  >
                    {agentAction === 'analyze' ? 'Analyzing…' : analysis?.needs_clarification ? 'Analyze with follow-up' : 'Analyze issue'}
                  </button>
                  {(analysis?.needs_clarification || data.clarification) && (
                    <label className="mt-4 block text-sm text-navy-700">
                      {analysis?.follow_up || 'Additional facts'}
                      <textarea
                        className="input-field mt-2"
                        rows={2}
                        maxLength={1000}
                        value={data.clarification || ''}
                        onChange={(event) => update('clarification', event.target.value)}
                      />
                    </label>
                  )}
                  {analysis?.category && (
                    <div className="mt-4 space-y-3 text-sm text-gray-700">
                      <p role="status">Suggested category: <strong>{CATEGORY_LABELS[analysis.category]}</strong></p>
                      {user ? (
                        <>
                          <label className="flex items-start gap-2">
                            <input type="checkbox" className="mt-1" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
                            <span>
                              {analysis.category === 'rental_deposit'
                                ? 'I reviewed the facts and requested action above. Use these details in the rental deposit notice.'
                                : analysis.provider === 'openai'
                                ? 'I reviewed the facts and agree to send the description, follow-up, demand, and amount to OpenAI. Leave names, addresses, and contact details out of those fields.'
                                : 'I reviewed the facts and want to draft the notice using Ollama on this computer.'}
                            </span>
                          </label>
                          <button type="button" className="btn-primary text-sm disabled:opacity-50" disabled={!confirmed} onClick={generateNotice}>
                            {agentAction === 'generate' ? 'Generating draft…' : analysis.category === 'rental_deposit' ? 'Generate notice draft' : 'Generate AI draft'}
                          </button>
                        </>
                      ) : (
                        <p>Sign in to generate an AI draft. You can use the manual preview below.</p>
                      )}
                    </div>
                  )}
                  {agentError && <p role="alert" className="mt-3 text-sm text-red-700">{agentError}</p>}
                </section>
              </div>
            </div>
          )}

          {/* Step 5: Preview */}
          {step === 5 && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div>
                  <h2 className="font-bold text-navy-700 text-lg">Notice Preview</h2>
                  <p className="text-gray-400 text-xs font-hindi">नोटिस का पूर्वावलोकन</p>
                </div>
                <button
                  onClick={handleDownload}
                  disabled={Boolean(wordingIncomplete)}
                  className="btn-primary text-sm disabled:opacity-50"
                  aria-label="Download notice as PDF"
                >
                  <Download className="w-4 h-4" />
                  Print / Save PDF
                </button>
              </div>
              {data.wording && (
                <details className="mb-5 rounded-xl border border-navy-100 p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-navy-700">Edit draft wording</summary>
                  <div className="mt-3 space-y-3">
                    {[
                      ['subject', 'Subject', 250, 2],
                      ['background', 'Statement of facts', 5002, 4],
                      ['request', 'Demand for resolution', 3000, 4],
                    ].map(([field, label, limit, rows]) => (
                      <label key={field} className="block text-sm text-gray-700">
                        {label}
                        <textarea
                          className="input-field mt-1"
                          maxLength={limit}
                          rows={rows}
                          value={data.wording[field]}
                          onChange={(event) => update('wording', { ...data.wording, [field]: event.target.value })}
                        />
                      </label>
                    ))}
                  </div>
                </details>
              )}
              {wordingIncomplete && <p role="alert" className="mb-3 text-sm text-red-700">Enter a subject and request before saving or printing.</p>}
              <NoticePreview data={data} />
              <div className="disclaimer-bar mt-6">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs">Check every statement against your records before sending. Please have a qualified lawyer review this draft.</p>
              </div>
            </div>
          )}

          {data.noticeType && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {user ? (
                <button type="button" onClick={saveDraft} className="btn-secondary text-sm disabled:opacity-50" disabled={saving || Boolean(wordingIncomplete)}>
                  {saving ? 'Saving…' : 'Save draft'}
                </button>
              ) : (
                <Link to="/login" className="btn-outline text-sm">Sign in to save drafts</Link>
              )}
              {saveMessage && (
                <p role={saveMessage.error ? 'alert' : 'status'} className={saveMessage.error ? 'text-sm text-red-700' : 'text-sm text-green-700'}>
                  {saveMessage.text}
                </p>
              )}
              {caseId && <Link to="/dashboard" className="text-sm font-semibold text-navy-700 hover:underline">My Cases</Link>}
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-100">
            {step > 1 ? (
              <button onClick={() => setStep(step - 1)} className="btn-outline text-sm">
                ← Previous
              </button>
            ) : <div />}

            {step < 5 ? (
              <button
                onClick={() => setStep(step + 1)}
                disabled={!canProceed()}
                className="btn-primary text-sm disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {step === 4 ? 'Preview notice' : 'Next'} <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={startOver} className="btn-outline text-sm">
                Start Over
              </button>
            )}
          </div>
        </fieldset>
      </div>
    </div>
  );
}
