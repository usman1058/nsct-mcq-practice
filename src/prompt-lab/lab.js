(() => {
  const exercises = {
    sailaab: {
      title: 'Sailaab Alert',
      brief: 'Sohanabad District needs a flood early-warning and evacuation service after a 2025 warning failure with an unknown cause. It has 14 gauges, incomplete historical data, a four-person IT team, nine months to deliver, PKR 90 million in capital funding, and PKR 15 million a year to operate. The district wants six hours of warning with at most one false alarm per season. Hill torrents can arrive suddenly, barrage releases may be reported by WhatsApp, and residents need alerts that work with feature phones, unreliable service, and local languages. Evacuation planning also needs to account for livestock. Local emergency services, residents, and telecom providers will need to coordinate.',
      weak: 'Use AI and IoT to predict floods and send alerts.',
      strong: 'Compare a gauge-threshold baseline with a probabilistic forecast under missing readings. Show which warnings each method would miss, how often it could raise a false alarm, and when an operator should switch to local voice or radio alerts.',
    },
    shuttle: {
      title: 'CampusLink',
      brief: 'Three campuses share six shuttle buses. Students miss transfers because routes change manually and GPS readings disappear around two buildings. Some passengers require wheelchair spaces, and many use prepaid phones with intermittent data. The university wants shorter waits and reliable accessible trips. The transport office has two developers, 12 weeks, and funding for existing phones and signs. Drivers need workable offline instructions. Students want arrival updates without the university retaining their daily travel histories.',
      weak: 'Create a smart shuttle app with live tracking.',
      strong: 'Compare fixed schedules with limited demand-based changes. Define maximum wait and missed accessible pickup targets, then test both options with missing GPS, full buses, and a data outage. Specify what location information can be deleted after each trip.',
    },
  };
  const criteria = [
    ['Knowledge and abstraction', 20, 'Ask for appropriate models and connect them to relevant computing concepts.'],
    ['Problem formulation', 25, 'Identify unknowns, stakeholders, constraints, and competing objectives.'],
    ['Design and evaluation', 25, 'Ask for a feasible design, failure cases, and measurable ways to test it.'],
    ['Tools and limitations', 20, 'Require justified tool choices and explain how their limits affect operations.'],
    ['Prompt craft and verifiability', 10, 'Give a clear role, ordered instructions, and deliverables that can be checked.'],
  ];
  const levels = ['Absent', 'Emerging', 'Developing', 'Proficient', 'Distinguished'];
  const byId = id => document.getElementById(id);
  const fields = Object.fromEntries(['scenario','mode','scenario-title','brief','guidance','words','clock',
    'draft-status','draft','start','submit','revise','reset','review','review-title','rubric','estimate','weak','strong',
    'ai-settings','ai-review','ai-output'].map(id => [id, byId(id)]));
  const storageKey = 'nsct-prompt-lab';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch { saved = {}; }
  const records = saved.records || {};
  fields.scenario.value = Object.hasOwn(exercises, saved.scenario) ? saved.scenario : 'sailaab';
  fields.mode.value = saved.mode === 'mock' ? 'mock' : 'guided';
  let canSave = true;
  let aiRequest;
  const key = () => fields.scenario.value + ':' + fields.mode.value;
  const mock = () => fields.mode.value === 'mock';
  const attempt = () => records[key()] ||= {draft: '', deadline: 0, submitted: false, levels: {}};

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({scenario: fields.scenario.value, mode: fields.mode.value, records}));
      canSave = true;
    } catch { canSave = false; }
  }

  function metadata() {
    const text = fields.draft.value.trim();
    fields.words.textContent = (text ? text.split(/\s+/u).length : 0) + ' words';
    fields.submit.disabled = !text;
  }

  function tick() {
    const record = attempt();
    fields.clock.hidden = !mock() || !record.deadline;
    if (fields.clock.hidden) return;
    const seconds = Math.max(0, Math.ceil((record.deadline - Date.now()) / 1000));
    fields.clock.textContent = record.submitted
      ? 'Mock submitted'
      : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} remaining`;
    if (!seconds && !record.submitted) submit(true);
  }

  function estimate() {
    const selected = attempt().levels;
    const count = criteria.filter((_, i) => Object.hasOwn(selected, i)).length;
    fields.estimate.textContent = count < criteria.length
      ? `Self-review levels selected ${count} of ${criteria.length}.`
      : `Practice estimate ${criteria.reduce((score, [,weight], i) => score + weight * selected[i] / 4, 0)}/100.`;
  }

  function render() {
    const exercise = exercises[fields.scenario.value];
    const record = attempt();
    const waiting = mock() && !record.deadline;
    fields['scenario-title'].textContent = exercise.title;
    fields.brief.textContent = exercise.brief;
    fields.guidance.hidden = mock() && !record.submitted;
    fields.draft.value = record.draft;
    fields.draft.readOnly = waiting || record.submitted;
    fields.draft.spellcheck = !mock();
    fields.start.hidden = !waiting;
    fields.submit.hidden = waiting || record.submitted;
    fields.revise.hidden = mock() || !record.submitted;
    fields.reset.disabled = !record.draft && !record.deadline;
    fields.review.hidden = !record.submitted;
    fields['draft-status'].textContent = waiting ? 'Start the timer when you are ready to write.'
      : record.expired ? 'Time is up. Your draft is ready for review.'
      : record.submitted ? 'Draft submitted.' : canSave ? 'Draft saves on this browser as you write.' : 'Browser storage is unavailable. Keep this page open to retain your draft.';
    fields.weak.textContent = 'Weak: ' + exercise.weak;
    fields.strong.textContent = 'Stronger: ' + exercise.strong;
    fields.rubric.innerHTML = criteria.map(([name,weight,detail],i) => `<label class="rubric-row field">
      <span><strong>${name}</strong> · ${weight} marks</span><span class="muted">${detail}</span>
      <select data-level="${i}" aria-label="${name} practice level">
        <option value="">Choose a level</option>${levels.map((level,k) =>
          `<option value="${k}" ${record.levels[i]===k?'selected':''}>${k} · ${level}</option>`).join('')}
      </select></label>`).join('');
    fields['ai-review'].disabled = !record.draft.trim();
    estimate();
    metadata();
    tick();
  }

  function stopReview() {
    aiRequest?.abort();
    aiRequest = undefined;
    fields['ai-output'].textContent = '';
  }

  function submit(expired = false) {
    const record = attempt();
    record.submitted = true;
    record.expired = expired;
    save();
    render();
    if (!expired) fields['review-title']?.focus();
  }

  for (const control of [fields.scenario, fields.mode]) {
    control.addEventListener('change', () => { stopReview(); save(); render(); });
  }
  fields.draft.addEventListener('input', () => {
    attempt().draft = fields.draft.value;
    save();
    metadata();
    fields.reset.disabled = !attempt().draft && !attempt().deadline;
    if (!canSave) fields['draft-status'].textContent = 'Browser storage is unavailable. Keep this page open to retain your draft.';
  });
  fields.start.addEventListener('click', () => {
    attempt().deadline = Date.now() + 30 * 60 * 1000;
    save(); render(); fields.draft.focus();
  });
  fields.submit.addEventListener('click', () => {
    if (attempt().draft.trim() && (!mock() || attempt().deadline)) submit();
  });
  fields.revise.addEventListener('click', () => {
    stopReview();
    Object.assign(attempt(), {submitted:false, levels:{}});
    save(); render(); fields.draft.focus();
  });
  fields.reset.addEventListener('click', () => {
    if (!window.confirm('Clear this draft, timer, and review?')) return;
    stopReview();
    delete records[key()];
    save(); render();
  });
  fields.rubric.addEventListener('change', event => {
    const index = event.target.dataset.level;
    if (index === undefined) return;
    if (event.target.value === '') delete attempt().levels[index];
    else attempt().levels[index] = Number(event.target.value);
    save(); estimate();
  });
  fields['ai-settings'].addEventListener('click', () => window.NSCTTutor.settings());
  fields['ai-review'].addEventListener('click', async () => {
    const record = attempt();
    if (!record.submitted || aiRequest) return;
    if (!window.NSCTTutor.connected()) {
      window.NSCTTutor.settings();
      return;
    }
    const request = new AbortController();
    aiRequest = request;
    fields['ai-review'].disabled = true;
    fields['ai-output'].textContent = 'Requesting feedback…';
    try {
      const answer = await window.NSCTTutor.ask('rubric', record.draft, exercises[fields.scenario.value].brief, request.signal);
      if (aiRequest === request) fields['ai-output'].textContent = answer;
    } catch (error) {
      if (aiRequest === request) fields['ai-output'].textContent = error.message;
    } finally {
      if (aiRequest === request) {
        aiRequest = undefined;
        fields['ai-review'].disabled = false;
      }
    }
  });
  setInterval(tick, 500);
  render();
})();
