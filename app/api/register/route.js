export const runtime = "nodejs";

function json(status, success, message) {
  return Response.json({ success, message }, { status, headers: { "Cache-Control": "no-store" } });
}

function cleanField(form, name, limit) {
  const value = form.get(name);
  if (value === null || value === undefined) return "";
  if (typeof value !== "string") throw new Error(`Invalid value for ${name}.`);
  const trimmed = value.trim();
  if (/[\u0000-\u001f\u007f]/u.test(trimmed) || [...trimmed].length > limit) {
    throw new Error(`Invalid value for ${name}.`);
  }
  return trimmed;
}

export async function POST(request) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return json(400, false, "Invalid form submission.");
  }

  let first, last, mobile, email, postData;
  try {
    first = cleanField(form, "first_name", 150);
    last = cleanField(form, "last_name", 150);
    mobile = cleanField(form, "mobile", 10);
    email = cleanField(form, "email", 254);

    const namePattern = /^(?=.*\p{L})[\p{L}\p{M} .'’‐-]+$/u;
    if (first.length < 2 || !namePattern.test(first)) {
      return json(422, false, "Enter a valid first name with at least two characters.");
    }
    if (last && !namePattern.test(last)) {
      return json(422, false, "Check your last name.");
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return json(422, false, "Enter a valid 10-digit Indian mobile number.");
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return json(422, false, "Enter a valid email address.");
    }

    postData = { first_name: first, last_name: last, mobile, email };
    for (const key of ["state", "city", "center"]) {
      const id = cleanField(form, key, 10);
      if (!/^[1-9]\d*$/.test(id)) return json(422, false, `Invalid or missing ${key} ID.`);
      postData[key] = id;
    }
    for (const key of ["course", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"]) {
      const value = cleanField(form, key, key === "course" ? 255 : 500);
      if (value) postData[key] = value;
    }
  } catch (error) {
    return json(422, false, error.message || "Invalid form data.");
  }

  postData.source = postData.utm_term === "Meta-GT" ? "128" : "127";

  let crmResponse;
  try {
    const body = new URLSearchParams(postData);
    const response = await fetch("https://crm.smartrain.org/externalInquirySave", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json"
      },
      body,
      signal: AbortSignal.timeout(20000),
      cache: "no-store"
    });
    const text = await response.text();
    let result;
    try { result = JSON.parse(text); } catch { result = null; }

    if (!response.ok || !result || typeof result !== "object") {
      return json(502, false, "Could not confirm submission. Please contact admissions before retrying.");
    }

    let confirmed = false;
    for (const key of ["action", "success", "status"]) {
      let flag = result[key];
      if (typeof flag === "string") flag = flag.trim().toLowerCase();
      if ([false, 0, "0", "false", "error", "failed", "failure"].includes(flag)) {
        return json(422, false, "Enquiry rejected. Check your details or contact admissions.");
      }
      if ([true, 1, "1", "true", "success", "successful"].includes(flag)) confirmed = true;
    }
    if (!confirmed || result.error || result.errors) {
      return json(502, false, "Could not confirm submission. Please contact admissions before retrying.");
    }
    crmResponse = result;
  } catch (error) {
    console.error("Jetking CRM submission error:", error);
    return json(502, false, "Could not confirm submission. Please contact admissions before retrying.");
  }

  // CRM acceptance is authoritative. LMS failure is logged and must not cause duplicate lead submissions.
  const lmsData = new URLSearchParams({
    name: `${first} ${last}`.trim(),
    email,
    mobile,
    state: "Gujarat",
    city: "Ahmedabad",
    course: "Maninagar",
    client: "jetking",
    utm_source: postData.utm_term || "NA",
    utm_medium: "NA",
    utm_campaign: "NA",
    adgroup: "NA",
    adtype: "NA",
    keyword: "NA",
    utm_subsource: "NA",
    gclid: "NA",
    ip: "NA",
    device: "NA",
    link: "NA"
  });

  try {
    const lmsResponse = await fetch("https://lms.thegrowthtrack.com/api/apply", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: lmsData,
      signal: AbortSignal.timeout(6000),
      cache: "no-store"
    });
    if (!lmsResponse.ok) {
      console.error("Jetking LMS submission returned HTTP", lmsResponse.status);
    }
  } catch (error) {
    console.error("Jetking LMS submission error:", error);
  }

  return json(200, true, "Enquiry submitted successfully.");
}
