export type CompensationType = 'salary' | 'contract-rate';
export type SalaryPeriod = 'annual' | 'monthly' | 'hourly';
export type RatePeriod = 'hourly' | 'daily' | 'project';
export type CompensationPeriod = SalaryPeriod | RatePeriod;

export interface DistributionBucket {
  label: string;
  count: number;
  percentage: number;
}

export interface AggregateInsightFixture {
  average: number;
  median: number;
  sampleSize: number;
  distribution: DistributionBucket[];
  demo: true;
}

export interface DemoCommunity {
  id: string;
  name: string;
  description: string;
  category: string;
  audience: string;
  eligibility: string;
  compensationType: CompensationType;
  currency: string;
  period: CompensationPeriod;
  illustrativeMemberCount: number;
  insights: AggregateInsightFixture;
  demo: true;
}

export interface SalaryContributionFormState {
  amount: string;
  currency: string;
  period: SalaryPeriod;
  role: string;
  experience: string;
  arrangement: string;
  location: string;
}

export interface ContractRateContributionFormState {
  amount: string;
  currency: string;
  period: RatePeriod;
  service: string;
  experience: string;
  location: string;
}

export interface DemoContributionHistoryItem {
  id: string;
  label: string;
  communityName: string;
  compensationType: CompensationType;
  period: CompensationPeriod;
  dateLabel: string;
  demo: true;
}

export const demoCommunities: DemoCommunity[] = [
  {
    id: 'software-engineers',
    name: 'Software Engineers',
    description: 'A broad view of compensation across software roles, experience levels, and work arrangements.',
    category: 'Engineering',
    audience: 'Software developers, platform engineers, and technical leads.',
    eligibility: 'People currently working in, or recently entering, a software engineering role.',
    compensationType: 'salary',
    currency: 'USD',
    period: 'annual',
    illustrativeMemberCount: 184,
    insights: {
      average: 142000,
      median: 136000,
      sampleSize: 184,
      distribution: [
        { label: 'Under $80k', count: 15, percentage: 8 },
        { label: '$80k–$119k', count: 42, percentage: 23 },
        { label: '$120k–$159k', count: 61, percentage: 33 },
        { label: '$160k–$199k', count: 44, percentage: 24 },
        { label: '$200k and over', count: 22, percentage: 12 },
      ],
      demo: true,
    },
    demo: true,
  },
  {
    id: 'product-design',
    name: 'Product & Design',
    description: 'An illustrative salary snapshot for people shaping and building digital products.',
    category: 'Product and design',
    audience: 'Product managers, product designers, and user-experience researchers.',
    eligibility: 'People whose primary work is product management, design, or user research.',
    compensationType: 'salary',
    currency: 'USD',
    period: 'annual',
    illustrativeMemberCount: 126,
    insights: {
      average: 131000,
      median: 126000,
      sampleSize: 126,
      distribution: [
        { label: 'Under $70k', count: 13, percentage: 10 },
        { label: '$70k–$109k', count: 32, percentage: 25 },
        { label: '$110k–$149k', count: 43, percentage: 34 },
        { label: '$150k–$189k', count: 27, percentage: 21 },
        { label: '$190k and over', count: 11, percentage: 9 },
      ],
      demo: true,
    },
    demo: true,
  },
  {
    id: 'independent-freelancers',
    name: 'Independent Freelancers',
    description: 'A sample view of hourly project rates across independent professional services.',
    category: 'Independent work',
    audience: 'Freelancers and independent consultants across disciplines.',
    eligibility: 'People working independently on client or project engagements.',
    compensationType: 'contract-rate',
    currency: 'USD',
    period: 'hourly',
    illustrativeMemberCount: 92,
    insights: {
      average: 96,
      median: 90,
      sampleSize: 92,
      distribution: [
        { label: 'Under $50/hr', count: 10, percentage: 11 },
        { label: '$50–$74/hr', count: 22, percentage: 24 },
        { label: '$75–$99/hr', count: 27, percentage: 29 },
        { label: '$100–$149/hr', count: 24, percentage: 26 },
        { label: '$150/hr and over', count: 9, percentage: 10 },
      ],
      demo: true,
    },
    demo: true,
  },
  {
    id: 'early-career',
    name: 'Students & Early Career',
    description: 'A gentle starting point for exploring early-career salary ranges by broad role family.',
    category: 'Early career',
    audience: 'Students, graduates, interns, and professionals in the first years of a career.',
    eligibility: 'People studying or within the first five years of their professional career.',
    compensationType: 'salary',
    currency: 'USD',
    period: 'annual',
    illustrativeMemberCount: 238,
    insights: {
      average: 82000,
      median: 78000,
      sampleSize: 238,
      distribution: [
        { label: 'Under $45k', count: 24, percentage: 10 },
        { label: '$45k–$69k', count: 59, percentage: 25 },
        { label: '$70k–$94k', count: 76, percentage: 32 },
        { label: '$95k–$124k', count: 55, percentage: 23 },
        { label: '$125k and over', count: 24, percentage: 10 },
      ],
      demo: true,
    },
    demo: true,
  },
  {
    id: 'consultant-network',
    name: 'Independent Consultants',
    description: 'Illustrative daily rates for experienced consultants working across client engagements.',
    category: 'Consulting',
    audience: 'Independent strategy, operations, technology, and research consultants.',
    eligibility: 'People currently providing professional consulting services independently.',
    compensationType: 'contract-rate',
    currency: 'USD',
    period: 'daily',
    illustrativeMemberCount: 74,
    insights: {
      average: 920,
      median: 850,
      sampleSize: 74,
      distribution: [
        { label: 'Under $500/day', count: 8, percentage: 11 },
        { label: '$500–$749/day', count: 17, percentage: 23 },
        { label: '$750–$999/day', count: 22, percentage: 30 },
        { label: '$1,000–$1,499/day', count: 19, percentage: 26 },
        { label: '$1,500/day and over', count: 8, percentage: 11 },
      ],
      demo: true,
    },
    demo: true,
  },
  {
    id: 'professional-services',
    name: 'Professional Services',
    description: 'A broad sample for people working across established professional and public-service fields.',
    category: 'Other professional groups',
    audience: 'Professionals across public service, education, operations, and community organizations.',
    eligibility: 'People working in a professional role outside the other named sample communities.',
    compensationType: 'salary',
    currency: 'USD',
    period: 'annual',
    illustrativeMemberCount: 103,
    insights: {
      average: 78000,
      median: 74000,
      sampleSize: 103,
      distribution: [
        { label: 'Under $45k', count: 11, percentage: 11 },
        { label: '$45k–$64k', count: 22, percentage: 21 },
        { label: '$65k–$84k', count: 34, percentage: 33 },
        { label: '$85k–$109k', count: 25, percentage: 24 },
        { label: '$110k and over', count: 11, percentage: 11 },
      ],
      demo: true,
    },
    demo: true,
  },
];

export const demoContributionHistory: DemoContributionHistoryItem[] = [
  { id: 'sample-history-1', label: 'Software role · annual salary', communityName: 'Software Engineers', compensationType: 'salary', period: 'annual', dateLabel: 'Sample entry · Oct 2026', demo: true },
  { id: 'sample-history-2', label: 'Independent work · hourly rate', communityName: 'Independent Freelancers', compensationType: 'contract-rate', period: 'hourly', dateLabel: 'Sample entry · Aug 2026', demo: true },
  { id: 'sample-history-3', label: 'Product role · annual salary', communityName: 'Product & Design', compensationType: 'salary', period: 'annual', dateLabel: 'Sample entry · Jun 2026', demo: true },
];

export const emptySalaryContribution: SalaryContributionFormState = {
  amount: '',
  currency: 'USD',
  period: 'annual',
  role: '',
  experience: '',
  arrangement: '',
  location: '',
};

export const emptyContractRateContribution: ContractRateContributionFormState = {
  amount: '',
  currency: 'USD',
  period: 'hourly',
  service: '',
  experience: '',
  location: '',
};