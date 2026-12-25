(() => {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canSpeak = Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  const canStudio = Boolean(AudioEngine);
  const canListen = Boolean(Recognition && window.isSecureContext);
  const letters = 'ABCD';
  const callSigns = ['Alpha', 'Bravo', 'Charlie', 'Delta'];
  const englishVoices = () => (window.speechSynthesis?.getVoices?.() || []).filter(voice => /^en(?:-|_|$)/i.test(voice.lang));
  const femaleNames = /\b(female|aria|ava|emma|jenny|sonia|natasha|michelle|jane|samantha|karen|susan|serena|moira|tessa|salli|joanna|zira|zira pro|hazel)\b/i;
  const enhancedNames = /natural|enhanced|premium|neural|siri/i;

  function preferredVoice(uri) {
    const voices = englishVoices();
    return voices.find(voice => voice.voiceURI === uri) ||
      voices.find(voice => femaleNames.test(voice.name) && enhancedNames.test(voice.name)) ||
      voices.find(voice => /\bgoogle\b/i.test(voice.name) && femaleNames.test(voice.name)) ||
      voices.find(voice => femaleNames.test(voice.name) && !/zira|hazel/i.test(voice.name)) ||
      voices.find(voice => femaleNames.test(voice.name)) ||
      voices.find(voice => enhancedNames.test(voice.name)) ||
      voices.find(voice => voice.default) || voices[0];
  }

  function parseAnswer(transcript) {
    const words = transcript.toLowerCase().replace(/['’]/g, '').replace(/[^a-z\s]/g, ' ').trim().replace(/\s+/g, ' ');
    if (/^(repeat( (that|the question))?|read (it|the question) again)$/.test(words)) return 'repeat';
    if (/^skip( (this|the) question)?$/.test(words)) return 'skip';
    if (/^pause( (the )?(round|quiz|voice))?$/.test(words)) return 'pause';
    if (/^(finish|end|submit)( (the |this )?(round|quiz|practice))?$/.test(words)) return 'finish';
    if (/^(score|results?|my (score|results?)|score so far|(whats|what is|tell me|give me|can i hear) my (score|results?)( so far)?|how am i doing)$/.test(words)) return 'score';
    const answer = words.replace(/^(?:(?:my |the )?answer is |i choose |i pick )?(?:option |letter )?/, '');
    const index = new Map([
      ['a', 0], ['ay', 0], ['alpha', 0], ['alfa', 0],
      ['b', 1], ['bee', 1], ['bravo', 1],
      ['c', 2], ['see', 2], ['sea', 2], ['charlie', 2],
      ['d', 3], ['dee', 3], ['delta', 3],
    ]).get(answer);
    if (index !== undefined) return index;
    const query = transcript.trim().replace(/^ask(?:\s+(?:the tutor|ai))?[:\s]+/i, '');
    if (/^ask\b|^(why|what|how|explain|define|can you explain)\b/i.test(transcript.trim()) && query) return {query};
  }

  function spokenText(text) {
    return String(text)
      .replace(/C\+\+/g, 'C plus plus')
      .replace(/C#/g, 'C sharp')
      .replace(/[%−]/g, symbol => symbol === '%' ? ' percent ' : ' minus ')
      .replace(/(^|[ (])-(?=\d)/g, '$1minus ')
      .replace(/<=|>=|==|!=|&&|\|\||<|>|=/g, symbol => ({
        '<=': ' less than or equal to ', '>=': ' greater than or equal to ',
        '==': ' equals ', '!=': ' does not equal ', '&&': ' logical and ',
        '||': ' logical or ', '<': ' less than ', '>': ' greater than ', '=': ' equals ',
      })[symbol]);
  }

  function create({question, setStatus, submit, advance, finish, preferences, score, tutor, studio}) {
    let session = 0;
    let running = false;
    let recognizer;
    let watchdog;
    let utterance;
    let retries = 0;
    let tutorRequest;
    let audioContext;
    let audioReady;
    let studioRequest;
    let studioSource;
    let browserFallback = false;

    function prepareAudio() {
      if (!canStudio || preferences().uri !== '@studio' || !studio?.connected()) return;
      try {
        audioContext ||= new AudioEngine();
        audioReady = audioContext.state === 'running' ? Promise.resolve() : audioContext.resume().catch(() => {});
      } catch {}
    }

    function stop() {
      session++;
      running = false;
      clearTimeout(watchdog);
      tutorRequest?.abort();
      tutorRequest = undefined;
      studioRequest?.abort();
      studioRequest = undefined;
      if (studioSource) {
        studioSource.onended = null;
        studioSource.stop();
        studioSource.disconnect();
        studioSource = undefined;
      }
      if (recognizer) {
        const mic = recognizer;
        recognizer = undefined;
        try { mic.abort(); } catch {}
      }
      if (utterance) {
        utterance = undefined;
        window.speechSynthesis.cancel();
      }
    }

    function pause(message = 'Paused. Resume voice or continue by tapping.') {
      stop();
      setStatus(message);
    }

    function speak(text, next = () => {}) {
      const pieces = Array.isArray(text) ? text : [text];
      const settings = preferences?.() || {};
      let voice = preferredVoice(settings.uri);
      const token = session;
      const script = pieces.join(' ').replace(/\s+/g, ' ').trim();
      const chunks = script.match(/.{1,220}(?:\s|$)|[^\s]{1,220}/gu) || [];
      function play(index) {
        if (token !== session) return;
        if (!canSpeak || index >= chunks.length) return next();
        const speech = new SpeechSynthesisUtterance(chunks[index]);
        utterance = speech;
        if (voice) speech.voice = voice;
        speech.lang = voice?.lang || 'en-US';
        speech.rate = Number(settings.rate) || 0.95;
        speech.onend = () => {
          if (token !== session || utterance !== speech) return;
          clearTimeout(watchdog);
          utterance = undefined;
          play(index + 1);
        };
        speech.onerror = event => {
          if (token !== session || utterance !== speech) return;
          clearTimeout(watchdog);
            const localVoices = englishVoices().filter(item => item.localService);
            const localVoice = voice && !voice.localService && (localVoices.find(item => femaleNames.test(item.name)) || localVoices[0]);
          if (localVoice && ['network', 'voice-unavailable', 'synthesis-unavailable', 'synthesis-failed'].includes(event.error)) {
            voice = localVoice;
            play(index);
          } else {
            pause('Audio playback failed. You can retry or continue by tapping.');
          }
        };
        watchdog = setTimeout(() => {
          pause('Audio playback timed out. You can retry or continue by tapping.');
        }, Math.max(15000, chunks[index].length * 150));
        window.speechSynthesis.speak(speech);
      }
      async function playStudio() {
        const request = new AbortController();
        studioRequest = request;
        try {
          setStatus('Preparing Studio audio…');
          await Promise.race([audioReady, new Promise(resolve => setTimeout(resolve, 750))]);
          if (token !== session) return;
          if (audioContext.state !== 'running') throw new Error('Audio context is suspended.');
          const bytes = await studio.speech(script, request.signal);
          if (token !== session) return;
          const buffer = await audioContext.decodeAudioData(bytes);
          if (token !== session) return;
          if (audioContext.state !== 'running') throw new Error('Audio context is suspended.');
          const source = audioContext.createBufferSource();
          source.buffer = buffer;
          source.playbackRate.value = Number(settings.rate) || 0.95;
          source.connect(audioContext.destination);
          source.start();
          studioSource = source;
          setStatus('Playing Studio audio…');
          source.onended = () => {
            if (token !== session || studioSource !== source) return;
            clearTimeout(watchdog);
            source.disconnect();
            studioSource = undefined;
            next();
          };
          watchdog = setTimeout(() => pause('Audio playback timed out. Resume when ready.'), (buffer.duration / source.playbackRate.value + 5) * 1000);
        } catch {
          if (token !== session) return;
          browserFallback = true;
          setStatus('Studio audio is unavailable. Using the browser voice.');
          play(0);
        } finally {
          if (studioRequest === request) studioRequest = undefined;
        }
      }
      if (settings.uri === '@studio' && !browserFallback && script && script.length <= 1200) {
        if (studio?.connected() && audioContext) {
          playStudio();
        } else {
          setStatus(studio?.connected() ? 'Using the browser voice.' : 'Studio voice needs a key in AI settings. Using the browser voice.');
          play(0);
        }
      } else play(0);
    }

    function listen(check = false) {
      if (!running) return;
      if (!canListen) {
        setStatus('Tap an option to answer.');
        return;
      }
      let mic;
      try { mic = new Recognition(); } catch {
        pause('The microphone could not start. You can retry or answer by tapping.');
        return;
      }
      recognizer = mic;
      mic.lang = 'en-US';
      mic.continuous = false;
      mic.interimResults = false;
      let command;
      let error;
      let heard = false;
      mic.onstart = () => {
        if (recognizer === mic) setStatus(check ? 'Listening for the headset check. Say hello.' : 'Listening. Answer, say “score”, or ask a question.');
      };
      mic.onresult = event => {
        if (recognizer !== mic) return;
        const transcript = event.results[event.resultIndex][0].transcript;
        heard = Boolean(transcript.trim());
        command = parseAnswer(transcript);
      };
      mic.onerror = event => {
        if (recognizer !== mic) return;
        error = event.error;
        if (error !== 'no-speech') {
          const message = ['not-allowed', 'service-not-allowed'].includes(error)
            ? 'Microphone access is unavailable. Check your browser permissions or answer by tapping.'
            : 'Speech recognition is unavailable. You can retry or answer by tapping.';
          pause(message);
        }
      };
      mic.onend = () => {
        if (recognizer !== mic) return;
        recognizer = undefined;
        clearTimeout(watchdog);
        if (check) return pause(heard && !error
          ? 'Microphone check passed. Your browser heard you.'
          : 'No speech detected. Check your audio input and try again.');
        if (command === undefined || error) return retry();
        retries = 0;
        if (command === 'repeat') read();
        else if (command === 'pause') pause();
        else if (command === 'finish') finish(true);
        else if (command === 'score') announceScore();
        else if (typeof command === 'object') askTutor(command.query, true);
        else answer(command === 'skip' ? null : command);
      };
      try {
        setStatus('Opening microphone…');
        mic.start();
        watchdog = setTimeout(() => pause('Listening timed out. Resume voice or answer by tapping.'), 18000);
      } catch {
        pause('The microphone could not start. You can retry or answer by tapping.');
      }
    }

    function retry() {
      if (retries++ >= 2) return pause('No clear answer heard. Resume voice or answer by tapping.');
      setStatus('No clear answer heard. Trying again…');
      speak('Try saying Alpha, Bravo, Charlie, or Delta.', listen);
    }

    function read() {
      const current = question();
      if (!current) return;
      stop();
      running = true;
      retries = 0;
      setStatus('Reading the question…');
      const options = current.options.map((option, i) => `Option ${letters[i]}: ${spokenText(option).trim().replace(/[.;,:]+$/, '')}.`);
      const prompt = ['Which would you choose?', 'What’s your answer?', 'Which one fits?'][(current.number - 1) % 3];
      const wording = spokenText(current.text).trim().replace(/[:;]+$/, '');
      const intro = current.number === 1 ? 'Let’s start with question one.' : `Question ${current.number}.`;
      speak([`${intro} ${wording}${/[.!?]$/.test(wording)?'':'.'}`, ...options, prompt], listen);
    }

    function answer(index) {
      const shouldRead = running;
      stop();
      const feedback = submit(index);
      if (feedback === undefined) return;
      if (shouldRead) {
        running = true;
        setStatus('Reading feedback…');
        speak(spokenText(feedback), () => advance(true));
      }
    }

    function summary(text, next) {
      stop();
      speak(text, next);
    }

    function listenNow() {
      stop();
      running = true;
      retries = 0;
      listen();
    }

    function checkMic() {
      stop();
      running = true;
      listen(true);
    }

    function announceScore() {
      const resume = running;
      stop();
      running = resume;
      const text = score();
      setStatus(text);
      speak(text, () => { if (resume) listen(); });
    }

    async function askTutor(query, aloud = false) {
      const resume = running && aloud;
      stop();
      running = resume;
      const token = session;
      const request = new AbortController();
      tutorRequest = request;
      try {
        const text = await tutor(query, request.signal);
        if (token !== session) return;
        if (aloud) speak(spokenText(text), () => { if (resume) listen(); });
      } finally {
        if (tutorRequest === request) tutorRequest = undefined;
      }
    }

    function prepare() {
      browserFallback = false;
      prepareAudio();
    }

    return {read, listenNow, checkMic, announceScore, askTutor, answer, pause, stop, summary, prepare, isRunning: () => running};
  }

  window.NSCTVoice = {create, canSpeak, canListen, canStudio, englishVoices, letters, callSigns};
})();
