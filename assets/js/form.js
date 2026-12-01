/**
 * Contact form: validation, submission, and a fallback that is never dead.
 *
 * This is a static site, so there is no server to post to. Two paths:
 *
 *   1. WEB3FORMS_KEY is set  -> POST to Web3Forms, show the success panel.
 *   2. WEB3FORMS_KEY is ''   -> open the visitor's mail client with the
 *                               message pre-filled.
 *
 * The fallback matters: an unconfigured form that silently swallows enquiries
 * is worse than no form at all.
 */

/* ══════════════════════════════════════════════════════════════════════════
   Web3Forms access key. Public by design: this is a static site, so the key
   ships to the browser and anyone can read it here or in the repository.
   That is how Web3Forms works and is not a leak - but it does mean the key
   can be used from anywhere. Locking it to a domain is a paid feature, so on
   the free plan the honeypot below is what actually holds spam back. Set it
   back to '' and the form reverts to opening the visitor's mail app.
   ══════════════════════════════════════════════════════════════════════════ */
const WEB3FORMS_KEY = '65904516-c180-4331-9722-e0e43aa73326';

/* Used by the mailto fallback and quoted in every error message. This is the
   address the site already publishes - structured data, the contact panel,
   the footer, the privacy policy and the terms all point here - so the two
   must not drift apart. */
const FALLBACK_EMAIL = 'info@abonex.in';

const ENDPOINT = 'https://api.web3forms.com/submit';

const RULES = {
  name: (v) => (v.trim().length < 2 ? 'Please enter your name' : ''),
  email: (v) =>
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? 'Please enter a valid email address' : '',
  /* Counts digits rather than matching a format. People write numbers with
     spaces, dashes, brackets and country codes, and rejecting a real number
     because of its punctuation loses an enquiry over nothing. */
  phone: (v) => {
    const digits = v.replace(/\D/g, '');
    if (!digits) return 'Please enter your phone number';
    return digits.length < 7 || digits.length > 15
      ? 'Please enter a valid phone number'
      : '';
  },
};

/* Business name and the message are not in RULES, and that is what makes them
   optional: validated() walks RULES, so a field without a rule is never
   checked and never blocks a send. Their labels carry no asterisk and their
   inputs no `required` either - the three have to agree, or the form rejects
   something it never said was needed. */

export function initForm() {
  const form = document.getElementById('contactForm');
  const statusEl = document.getElementById('formStatus');
  const successEl = document.getElementById('formSuccess');
  const submitBtn = document.getElementById('formSubmit');
  if (!form) return;

  const fieldOf = (input) => input.closest('.field');
  const errorOf = (input) => document.getElementById(`e-${input.name}`);

  const setError = (input, message) => {
    const field = fieldOf(input);
    const slot = errorOf(input);
    if (field) field.classList.toggle('has-error', Boolean(message));
    if (slot) slot.textContent = message;
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  };

  const validate = (input) => {
    const rule = RULES[input.name];
    if (!rule) return true;
    const message = rule(input.value);
    setError(input, message);
    return !message;
  };

  const validated = () => Object.keys(RULES).map((n) => form.elements[n]).filter(Boolean);

  /**
   * Honeypot. `botcheck` is hidden from people but visible to a script that
   * fills every field it finds; Web3Forms discards any submission where it is
   * set. A public form without one collects spam within days.
   */
  const trapped = () => Boolean(form.elements.botcheck?.checked);

  // Validate on blur, and clear an existing error as soon as the visitor
  // starts fixing it — never scold mid-typing.
  validated().forEach((input) => {
    input.addEventListener('blur', () => validate(input));
    input.addEventListener('input', () => {
      if (fieldOf(input)?.classList.contains('has-error')) validate(input);
    });
  });

  const showStatus = (message, isError = false) => {
    if (!statusEl) return;
    /* Unhide BEFORE writing the text, never after. A `hidden` element is out
       of the accessibility tree, so a live region that is filled while hidden
       and revealed afterwards is announced inconsistently - some screen
       reader and browser pairings miss it entirely. Revealing an empty region
       first and then writing into it is the ordering they all handle. */
    statusEl.hidden = false;
    statusEl.classList.toggle('form__status--error', isError);
    statusEl.textContent = message;
  };

  const hideStatus = () => {
    if (statusEl) statusEl.hidden = true;
  };

  /**
   * One submission at a time.
   *
   * `aria-busy` plus `pointer-events: none` was not enough: it stops a second
   * CLICK but not a second Enter press, and the flag was only ever set on the
   * Web3Forms branch. Measured before this guard, three rapid clicks fired the
   * handler three times - which is three identical enquiries in the inbox the
   * moment a real key is in place, and three mail windows before that.
   */
  let submitting = false;

  const lock = () => {
    submitting = true;
    if (!submitBtn) return;
    submitBtn.disabled = true;
    submitBtn.setAttribute('aria-busy', 'true');
  };

  const unlock = () => {
    submitting = false;
    if (!submitBtn) return;
    submitBtn.disabled = false;
    submitBtn.removeAttribute('aria-busy');
  };

  /**
   * Load the thank-you panel's WhatsApp button with what they just wrote.
   *
   * Someone who has filled in five fields and pressed send should not have to
   * type the whole thing again to follow up on WhatsApp - this is the one
   * moment where we know exactly what they wanted to say. The message is
   * phrased from their side, because it sends from their number.
   *
   * The number is read back off the href rather than repeated here: it is
   * already in the markup, and a second copy in JS is a thing that drifts.
   * If the element is missing the button simply stays a plain chat link.
   */
  const primeWhatsapp = (data) => {
    const link = document.getElementById('formWhatsapp');
    if (!link) return;

    // Long enquiries make for an unwieldy URL, and the full text is already
    // on its way by email - so the chat carries the gist, not everything.
    const MAX = 800;
    const body =
      data.message.length > MAX ? `${data.message.slice(0, MAX).trimEnd()}…` : data.message;

    const text = [
      'Hi ABONEX — I just sent an enquiry through your website.',
      '',
      `Name: ${data.name}`,
      `Business: ${data.business}`,
      '',
      body,
    ].join('\n');

    link.href = `${link.href.split('?')[0]}?text=${encodeURIComponent(text)}`;
  };

  const succeed = () => {
    form.hidden = true;
    if (successEl) successEl.hidden = false;
    successEl?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;
    hideStatus();

    const inputs = validated();
    const invalid = inputs.filter((input) => !validate(input));

    if (invalid.length) {
      invalid[0].focus();
      showStatus(
        `Please correct ${invalid.length === 1 ? 'the highlighted field' : 'the highlighted fields'} and try again.`,
        true
      );
      return;
    }

    lock();

    const data = Object.fromEntries(new FormData(form).entries());

    /* ------------------------------------------------- mailto fallback */

    if (!WEB3FORMS_KEY) {
      const subject = `Website enquiry — ${data.business || data.name}`;
      const body = [
        `Name: ${data.name}`,
        `Email: ${data.email}`,
        `Phone: ${data.phone}`,
        // Optional now, so an empty one must not leave a labelled blank
        // line in the message.
        data.business ? `Business: ${data.business}` : '',
        '',
        data.message,
      ]
        .filter((line, k, all) => line !== '' || all[k - 1] !== '')
        .join('\n');

      window.location.href =
        `mailto:${FALLBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      showStatus(
        'Opening your email app with this message ready to send. ' +
          'If nothing happens, email us directly at ' + FALLBACK_EMAIL + '.'
      );

      /* Released on a timer rather than left locked: nothing was actually
         sent, so a visitor whose mail client never opened must be able to try
         again - just not inside the double-click window. */
      setTimeout(unlock, 1500);
      return;
    }

    /* ----------------------------------------------------- Web3Forms */

    if (trapped()) {
      unlock();
      succeed();          // look identical to success; tell the bot nothing
      return;
    }

    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: `Website enquiry — ${data.business || data.name}`,
          from_name: 'ABONEX Solutions website',
          // Sets the Reply-To header, so hitting reply in your inbox goes to
          // the person who enquired rather than to Web3Forms.
          replyto: data.email,
          ...data,
        }),
      });

      const result = await res.json().catch(() => ({}));

      if (res.ok && result.success) {
        primeWhatsapp(data);
        succeed();
      } else {
        showStatus(
          `We could not send that${result.message ? ` (${result.message})` : ''}. ` +
            `Please email us directly at ${FALLBACK_EMAIL}.`,
          true
        );
      }
    } catch {
      showStatus(
        `We could not reach the server — please check your connection, ` +
          `or email us directly at ${FALLBACK_EMAIL}.`,
        true
      );
    } finally {
      unlock();
    }
  });
}
