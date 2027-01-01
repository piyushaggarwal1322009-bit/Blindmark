import { describe, expect, it } from 'vitest';
import { demoCommunities, demoContributionHistory } from './customer';

describe('customer demo fixtures', () => {
  it('marks every community, insight, and history item as synthetic demo data', () => {
    expect(demoCommunities.every((community) => community.demo && community.insights.demo)).toBe(true);
    expect(demoContributionHistory.every((entry) => entry.demo)).toBe(true);
  });

  it('keeps distribution counts aligned with each aggregate sample size', () => {
    for (const community of demoCommunities) {
      const distributionCount = community.insights.distribution.reduce((total, bucket) => total + bucket.count, 0);
      expect(distributionCount).toBe(community.insights.sampleSize);
    }
  });

  it('provides both compensation families without storing contribution values in history', () => {
    expect(demoCommunities.some((community) => community.compensationType === 'salary')).toBe(true);
    expect(demoCommunities.some((community) => community.compensationType === 'contract-rate')).toBe(true);
    expect(demoContributionHistory.every((entry) => !('amount' in entry) && !('rate' in entry))).toBe(true);
  });
});