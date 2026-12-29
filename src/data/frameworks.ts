export interface FrameworkSection {
  id: 'challenger' | 'spin' | 'sandler' | 'voss';
  name: string;
  author: string;
  bestFor: string;
  coreRule: string;
  steps: Array<{
    stage: string;
    principle: string;
    malaysianExample: string;
  }>;
  neverDo: string;
}

export const SALES_FRAMEWORKS: FrameworkSection[] = [
  {
    id: 'challenger',
    name: 'The Challenger Sale',
    author: 'Matthew Dixon & Brent Adamson',
    bestFor: 'High-income professionals (Doctors, Dentists, Lawyers, Accountants) who already think they "know insurance".',
    coreRule:
      'Teach, Tailor, Take Control. Never start by asking "what keeps you up at night?" Lead with a commercial insight that reframes how they see their own risk, drown the status quo in real numbers, then present the new way.',
    steps: [
      {
        stage: '1. The Warmer',
        principle: 'Prove you understand their exact industry world before teaching.',
        malaysianExample:
          '"Most solo clinic owners I speak to in KL carry a RM25k to RM40k monthly overhead even before they pay themselves."',
      },
      {
        stage: '2. The Reframe',
        principle: 'Introduce a blind spot they have not priced into their business.',
        malaysianExample:
          '"Everyone insures their hospital bill. Almost nobody insures the 6 months of clinic rent, staff payroll, and lost billings when the doctor is recovering at home."',
      },
      {
        stage: '3. Rational Drowning',
        principle: 'Use hard numbers so the cost of doing nothing feels undeniable.',
        malaysianExample:
          '"A medical card pays the hospital RM80k. It pays your clinic RM0. Three months off-duty drains RM90k straight out of personal savings."',
      },
      {
        stage: '4. Take Control',
        principle: 'Guide the next step calmly instead of begging for permission.',
        malaysianExample:
          '"Let us run your exact monthly burn rate for 15 minutes on Thursday at 2pm. If your current policy already covers it, I will tell you straight and shake your hand."',
      },
    ],
    neverDo:
      'Do not dilute the reframe by being overly apologetic or jumping straight into product brochures before the prospect feels the cost of their blind spot.',
  },
  {
    id: 'spin',
    name: 'SPIN Selling',
    author: 'Neil Rackham',
    bestFor: 'Phone discovery calls and seated fact-finding meetings.',
    coreRule:
      'Amateurs ask too many Situation questions and pitch at Problem. Closers spend their energy on Implication questions until the prospect states the Need-Payoff themselves.',
    steps: [
      {
        stage: 'S - Situation',
        principle: 'Keep this brief (2 questions max). Do your homework on Google Maps / SSM first.',
        malaysianExample:
          '"Dr., you are running this clinic as the main practitioner with 3 clinic assistants, right?"',
      },
      {
        stage: 'P - Problem',
        principle: 'Locate the exposed nerve without lecturing.',
        malaysianExample:
          '"If you had to take 60 days off for recovery, do you have a locum who can immediately replace your full daily revenue?"',
      },
      {
        stage: 'I - Implication (The Closer)',
        principle: 'Stack the real-world consequences of that problem on their family and cashflow.',
        malaysianExample:
          '"So if revenue drops 70% while rent, equipment instalments, and staff salaries keep running, how many months before that starts eating into your children\'s education fund?"',
      },
      {
        stage: 'N - Need-Payoff',
        principle: 'Let them voice the value of solving it before you quote a single Ringgit.',
        malaysianExample:
          '"If a separate income-replacement payout covered your fixed overhead automatically during recovery, how much pressure would that take off your spouse?"',
      },
    ],
    neverDo:
      'Do not interrogate them with 10 Situation questions you could have checked online, and never pitch a plan the second they admit a Problem.',
  },
  {
    id: 'sandler',
    name: 'Sandler Selling System',
    author: 'David Sandler',
    bestFor: 'Cold walk-ins, gatekeepers, and breaking the "Fikir dulu / Send me quotation" stall.',
    coreRule:
      'Equal Business Stature. Never chase. Use an Upfront Contract to remove pressure, dig through the Pain Funnel, and use Negative Reverse Selling when prospects pull away.',
    steps: [
      {
        stage: 'Upfront Contract',
        principle: 'Agree on time, purpose, and that "No" is completely okay.',
        malaysianExample:
          '"Tuan, saya cuma nak 2 minit je. Saya explain ringkas kenapa saya singgah. Kalau tak relevan, tuan cakap je tak perlu, saya terus gerak. Fair enough?"',
      },
      {
        stage: 'The Pain Funnel',
        principle: 'Move from surface complaint -> specific example -> financial cost -> personal impact.',
        malaysianExample:
          '"Tell me more about that... How long has that been a concern? What does that cost you if it happens this year? How do you feel about leaving it like that?"',
      },
      {
        stage: 'Negative Reverse Selling',
        principle: 'Lean away instead of pushing when they hesitate. People resist pressure and chase honesty.',
        malaysianExample:
          '"Tuan, bunyi macam benda ni belum jadi keutamaan tahun ni. Patut ke kita stop dulu je daripada bazir masa tuan?" (They will often reply: "Eh tak, sebenarnya penting juga...")',
      },
    ],
    neverDo:
      'Never give free unpaid consulting (sending 3 detailed quotations on WhatsApp) to a prospect who refuses to commit 15 minutes to review them with you.',
  },
  {
    id: 'voss',
    name: 'Tactical Empathy (Never Split the Difference)',
    author: 'Chris Voss (Former FBI Lead Negotiator)',
    bestFor: 'Unannounced walk-ins, defensive prospects, price objections, and WhatsApp blue-tick ghosting.',
    coreRule:
      'People feel safe saying "No" and trapped saying "Yes". Diffuse resistance first with an Accusation Audit and Labeling, then guide them with Calibrated "How/What" questions.',
    steps: [
      {
        stage: 'Accusation Audit',
        principle: 'Say every negative thought they have about you BEFORE they can say it.',
        malaysianExample:
          '"Tuan mesti fikir, alamak lagi satu ejen takaful datang kacau masa tengah sibuk..." (Watch their shoulders drop immediately.)',
      },
      {
        stage: 'Labeling',
        principle: 'Name their emotion neutrally using "It seems like..." / "Nampak macam..."',
        malaysianExample:
          '"It sounds like you have been burned by an agent who disappeared after signing before." (Pause. Let them fill the silence.)',
      },
      {
        stage: 'No-Oriented Ghosting Killer',
        principle: 'Replace needy "Just checking in" messages with a 1-line "No" question.',
        malaysianExample:
          '"Salam Dr., have you given up on sorting out your clinic income protection this year?" (Triggers an instant "No, I was just swamped!")',
      },
      {
        stage: 'Calibrated "How / What"',
        principle: 'Turn their objection into a problem they help you solve.',
        malaysianExample:
          '"How would your family handle the monthly commitments if you couldn\'t work for 6 months?"',
      },
    ],
    neverDo:
      'Never send "Hi Tuan, just following up :)" on WhatsApp. It signals low status and gets ignored.',
  },
];
