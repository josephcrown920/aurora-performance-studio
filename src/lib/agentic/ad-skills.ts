export type AdSkillContext = {
  objective: string;
  destination: string;
  tracking: { id: string; event: string; consent: boolean; method: string };
  targeting: { ages: string[]; gender: string; interests: string[]; advantage: boolean; placements: string[]; automaticPlacements: boolean };
  locations: string[];
};
export type AdSkillReview = { id: string; name: string; status: 'draft' | 'setup_required' | 'review_required'; recommendation: string };

/** Deterministic planning skills, not an autonomous paid execution loop. */
export function reviewAdSkills(brief: AdSkillContext): AdSkillReview[] {
  const traffic = /traffic/i.test(brief.objective);
  const spotifyDestination = new URL(brief.destination).hostname === 'open.spotify.com';
  const limitedOutcome = traffic && ['lead', 'purchase'].includes(brief.tracking.event);
  return [
    {
      id: 'goal', name: 'Traffic & conversion strategy', status: limitedOutcome ? 'review_required' : 'draft',
      recommendation: limitedOutcome
        ? 'Your Traffic objective and lead/purchase outcome differ. Choose the intended goal before launch; do not treat clicks as conversions.'
        : traffic
          ? 'Plan for destination visits or landing-page views where supported, not just all-clicks. Use a clear listen/watch CTA; optimize toward conversions only after the matching event and eligibility are verified.'
          : 'Match the campaign objective to the outcome you actually want; cheaper views are not automatically better customers.',
    },
    {
      id: 'audience', name: 'Audience & geography', status: 'draft',
      recommendation: `Keep ${brief.locations.join(', ')} and ${brief.targeting.ages.join(', ') || 'all age groups'} in the draft. ${brief.targeting.advantage ? 'Automatic expansion is requested; verify which ages and interests are suggestions rather than hard limits.' : 'Manual audience requested; verify each age, gender and interest restriction with the chosen platform.'} Never assume targeting options work identically across platforms.`,
    },
    {
      id: 'creative', name: 'Creative & message testing', status: 'draft',
      recommendation: 'Prepare three approved creative angles with one clear offer and CTA. Compare real destination-click and outcome counts under the same dates and attribution; do not declare a winning creative from forecasts.',
    },
    {
      id: 'measurement', name: 'Pixel & Conversions API readiness', status: 'setup_required',
      recommendation: spotifyDestination
        ? 'You cannot install your Pixel on Spotify’s pages or infer music streams from ad clicks. Measure permitted outbound clicks on a landing page you control; label that proxy separately from listening.'
        : `Requested measurement: ${brief.tracking.method}, ${brief.tracking.event}. ${brief.tracking.id ? 'Identifier recorded but not verified.' : 'Add the account’s verified pixel/conversion identifier.'} Review consent before installation; paired browser/server events need the same event name and event ID for deduplication. A configuration checkbox is not visitor consent evidence.`,
    },
    {
      id: 'reporting', name: 'Funnel & attribution review', status: 'setup_required',
      recommendation: 'Read actual impressions, destination clicks, page arrivals and the chosen outcome separately. Missing tracking, low volume and attribution delay must be checked before blaming the audience or page. No live account is connected.',
    },
    {
      id: 'approval', name: 'Approval & optimization guard', status: 'setup_required',
      recommendation: 'No live changes are available. Once connected, publishing, spending and every budget change require separate explicit approval of the exact account, action and amount. Never raise budgets or promise maximum conversions from an estimate.',
    },
  ];
}