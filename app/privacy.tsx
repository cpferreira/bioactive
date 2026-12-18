import React from 'react';
import { Screen, Title, Section, Tx } from '../src/ui';
import { PRIVACY, EFFECTIVE, DISCLAIMER } from '../src/legal';

export default function Privacy() {
  return (
    <Screen back>
      <Title sub={`Effective ${EFFECTIVE}`}>Privacy policy</Title>
      {PRIVACY.map((s) => (
        <React.Fragment key={s.title}>
          <Section label={s.title} />
          {s.body.map((p, i) => <Tx key={i} s="body" style={{ paddingTop: 16 }}>{p}</Tx>)}
        </React.Fragment>
      ))}
      <Section label="Health information" />
      <Tx s="body" style={{ paddingTop: 16, paddingBottom: 24 }}>{DISCLAIMER}</Tx>
    </Screen>
  );
}
