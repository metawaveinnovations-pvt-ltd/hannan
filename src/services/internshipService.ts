export interface InternshipApplicationPayload {
  fullName: string;
  email: string;
  phone: string;
  education: string;
  field: string;
  skills: string;
  motivation: string;
  portfolioUrl?: string;
}

export interface InternshipSubmissionResult {
  mode: 'backend_delivered' | 'prepared_for_direct_channel';
  formattedApplication: string;
}

/**
 * Internship application submission adapter.
 * When VITE_INTERNSHIP_ENDPOINT is configured in the environment, it posts JSON
 * to that endpoint. Otherwise, it validates and formats the structured application
 * cleanly for direct submission via IDH WhatsApp channels or clipboard without
 * fabricating a server-side confirmation.
 */
export async function submitInternshipApplication(
  payload: InternshipApplicationPayload
): Promise<InternshipSubmissionResult> {
  const endpoint = import.meta.env.VITE_INTERNSHIP_ENDPOINT as
    | string
    | undefined;

  const formattedApplication = [
    'Internship Application — Innovative Design Hub (IDH)',
    '',
    `Full Name: ${payload.fullName.trim()}`,
    `Email: ${payload.email.trim()}`,
    `Phone: ${payload.phone.trim()}`,
    `Education / Qualification: ${payload.education.trim()}`,
    `Selected Internship Field: ${payload.field}`,
    `Relevant Skills: ${payload.skills.trim()}`,
    `Why I Want to Join: ${payload.motivation.trim()}`,
    ...(payload.portfolioUrl?.trim()
      ? [`Portfolio / LinkedIn: ${payload.portfolioUrl.trim()}`]
      : []),
  ].join('\n');

  if (endpoint) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(
        'Unable to submit your internship application right now. Please contact IDH directly via phone or WhatsApp.'
      );
    }

    return {
      mode: 'backend_delivered',
      formattedApplication,
    };
  }

  return {
    mode: 'prepared_for_direct_channel',
    formattedApplication,
  };
}
