/**
 * VerifyQueue.jsx
 * Swiggy verifier portal (/campus/verify). The pending colleges / events / evidence
 * queue with approve and reject actions is added in Phase B.
 */

import React from 'react';
import { Card, EmptyState } from '../../components/ui';

export default function VerifyQueue() {
  return (
    <div className="container campus-page">
      <header className="campus-head">
        <p className="eyebrow">Campus Connect · Verification</p>
        <h1>Verification queue</h1>
        <p className="muted">Review policy is configurable.</p>
      </header>

      <Card>
        <EmptyState icon="🛡️" title="Queue coming next">
          Pending colleges, events and evidence will be listed here for approval.
        </EmptyState>
      </Card>
    </div>
  );
}
