import { GoogleGenAI } from '@google/genai';

document.addEventListener('DOMContentLoaded', () => {

  // Set up PDF.js worker
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';

  const regenBtn = document.getElementById('regenerate-btn');
  const loader = document.getElementById('regen-loader');

  // MODAL ELEMENTS
  const modal = document.getElementById('upload-modal');
  const openModalBtnIcon = document.getElementById('open-upload-modal-btn');
  const openModalTextBtn = document.getElementById('open-upload-modal-text-btn');
  const closeModalBtn = document.getElementById('close-modal-btn');
  const saveUploadBtn = document.getElementById('save-upload-btn');

  const dropZone = document.getElementById('modal-drop-zone');
  const fileInput = document.getElementById('modal-file-input');
  const modalPasteArea = document.getElementById('modal-paste-area');

  // SIDEBAR ELEMENTS
  const masterFileNameLabel = document.getElementById('master-file-name');
  const sidebarStaticInfo = document.getElementById('sidebar-static-info');
  const resumeSummary = document.getElementById('resume-summary');
  const resumeExpList = document.getElementById('resume-exp-list');
  const resumeTitleBox = document.querySelector('.doc-header h1');

  // Modal Open/Close Logic
  function openModal() { modal.classList.remove('hidden'); }
  function closeModal() { modal.classList.add('hidden'); }

  openModalBtnIcon.addEventListener('click', openModal);
  openModalTextBtn.addEventListener('click', openModal);
  closeModalBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  // ----------------------------------------------------
  // EXTRACTION LOGIC
  // ----------------------------------------------------
  dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
  dropZone.addEventListener('dragleave', () => { dropZone.classList.remove('dragover'); });
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault(); dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
      fileInput.files = e.dataTransfer.files;
      handleFileSelection(e.dataTransfer.files[0]);
    }
  });

  dropZone.addEventListener('click', () => { fileInput.click(); });
  fileInput.addEventListener('change', () => {
    if (fileInput.files.length) handleFileSelection(fileInput.files[0]);
  });

  function handleFileSelection(file) {
    dropZone.innerHTML = `
      <svg style="color:var(--success); margin-bottom: 0.5rem;" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
      <p style="color:var(--text-main); font-weight:500;">${file.name}</p>
      <p class="text-sm text-dim mt-2">Extracting structure...</p>
    `;

    if (file.type === "application/pdf") {
      const fileReader = new FileReader();
      fileReader.onload = async function () {
        const typedarray = new Uint8Array(this.result);
        try {
          const pdf = await pdfjsLib.getDocument(typedarray).promise;
          let maxPages = Math.min(pdf.numPages, 3);
          let textBuffer = [];

          for (let j = 1; j <= maxPages; j++) {
            let page = await pdf.getPage(j);
            let textContent = await page.getTextContent();
            let lastY = -1;
            let pageText = '';
            textContent.items.forEach(item => {
              if (lastY !== item.transform[5]) {
                pageText += '\\n' + item.str;
                lastY = item.transform[5];
              } else {
                pageText += ' ' + item.str;
              }
            });
            textBuffer.push(pageText);
          }

          let finalExtractedText = textBuffer.join('\\n\\n').trim();
          modalPasteArea.value = finalExtractedText.substring(0, 3000);
          dropZone.querySelector('p.text-dim').innerText = "Extracted successfully!";
        } catch (err) {
          dropZone.querySelector('p.text-dim').innerText = "Error parsing PDF. Please paste text.";
        }
      };
      fileReader.readAsArrayBuffer(file);
    } else {
      dropZone.querySelector('p.text-dim').innerText = "Uploaded standard document!";
    }
    dropZone.dataset.pendingFileName = file.name;
  }

  saveUploadBtn.addEventListener('click', () => {
    const pendingName = dropZone.dataset.pendingFileName;
    const rawText = modalPasteArea.value.trim();

    if (pendingName || rawText.length > 0) {
      masterFileNameLabel.innerText = pendingName || "Pasted Raw Text";
      masterFileNameLabel.style.color = 'var(--success)';
      setTimeout(() => masterFileNameLabel.style.color = 'var(--text-main)', 1500);

      if (rawText.length > 0) {
        const splitText = rawText.split('\\n').filter(l => l.trim().length > 0);
        let extractedName = splitText[0] || "Jane Doe";
        if (extractedName.length > 30) extractedName = "Jane Doe";

        sidebarStaticInfo.innerHTML = `<strong>Extracted Data:</strong><br/>${extractedName}<br/>jdoe@email.com | +1 555...<br/>...`;
        resumeTitleBox.innerText = extractedName.toUpperCase();
      }
    }
    closeModal();
  });

  // ----------------------------------------------------
  // GEMINI API REGENERATE LOGIC
  // ----------------------------------------------------
  regenBtn.addEventListener('click', async () => {
    // ⚠️ SECURE YOUR GEMINI API KEY ⚠️
    // Insert your API Key below for local testing.
    // WARNING: Do NOT commit this active key to public repositories (handled heavily by .gitignore or .env migration strategy).
    const apiKey = 'YOUR_API_KEY_HERE';

    if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
      alert("API KEY MISSING: Please open app.js and paste your Gemini API Key into the 'apiKey' variable on line 128 to use the AI functionality.");
      return;
    }

    loader.classList.remove('hidden');
    regenBtn.disabled = true;
    regenBtn.innerHTML = 'Asking Gemini...';

    document.querySelectorAll('.highlight-ai').forEach(h => {
      h.style.backgroundColor = 'transparent';
      h.style.borderBottom = 'none';
      h.classList.remove('highlight-ai');
    });

    const jdText = document.getElementById('sidebar-jd-text') ? document.getElementById('sidebar-jd-text').value : "";
    const coreResumeData = document.getElementById('resume-document').innerText;

    const promptText = `
You are an expert ATS Resume Analyzer and Optimizer.
I will provide you my Job Description and my current resume text.
Your task is to tailor my "PROFESSIONAL SUMMARY" and my top "EXPERIENCE" bullets to perfection based on the keywords in the Job Description.

Job Description:
${jdText}

Current Resume:
${coreResumeData}

Instructions:
1. Write a highly tailored HTML snippet replacing my Professional Summary. Use <span class="highlight-ai"> around the words you changed or added.
2. Write a highly tailored HTML snippet of <li> tags replacing the bullet points for my main Experience block. Use <span class="highlight-ai"> around the words you adapted for the JD.
3. Write a highly tailored HTML snippet replacing my Technical Skills section, prioritizing technologies mentioned in the JD. Return it as a series of comma-separated words with <strong> labels for categories.
4. Calculate a rigorous ATS Match Score (1 to 100) based strictly on how well my resume overlaps with the JD requirements.
5. Write 3 insight logs explaining what you changed (Structure Change, Keyword Change, Verb Change). Give them a color field ('orange', 'green', 'blue') respectively.
6. Write 1 Professional Tip for the upcoming interview based on the JD.
7. Analyze my current projects/experience against the JD, and suggest 2 specific "Project Gaps". Recommend what new project I should build or what existing project I should re-describe to stand out.

You MUST respond strictly in the following JSON format without any markdown blocks or explanation.
{
  "summary_html": "the new p tag html",
  "experience_html": "the new li tags html",
  "skills_html": "<strong>Front-End:</strong> Skill1, Skill2<br/>...",
  "ats_score": 85,
  "logs": [
    {"color": "orange", "title": "Change Title", "text": "Detailed log"}
  ],
  "pro_tip": "The tip...",
  "project_suggestions": [
    {"title": "Suggested Project", "description": "Why you should build it..."}
  ]
}
    `;

    try {
      const ai = new GoogleGenAI({ apiKey: apiKey });

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: promptText,
        config: {
          responseMimeType: 'application/json'
        }
      });
      // Sanitize potential markdown artifacts gracefully before parsing
      let jsonInput = response.text.trim();
      if (jsonInput.startsWith("```")) {
        jsonInput = jsonInput.replace(/^```(json)?\n?/, '').replace(/\n?```$/, '');
      }

      const parsed = JSON.parse(jsonInput);

      // Inject HTML
      resumeSummary.innerHTML = parsed.summary_html;
      resumeExpList.innerHTML = parsed.experience_html;

      const skillsBlock = document.getElementById('resume-technical-skills');
      if (skillsBlock) {
        skillsBlock.innerHTML = parsed.skills_html;
      }

      // Inject ATS Score
      const atsScore = parsed.ats_score || 0;
      const atsRing = document.getElementById('ats-score-ring');
      const atsText = document.getElementById('ats-score-text');
      if (atsRing && atsText) {
        atsText.textContent = atsScore + '%';
        atsRing.setAttribute('stroke-dasharray', `${atsScore}, 100`);
        // Color gradient change based on score
        if (atsScore < 60) atsRing.style.stroke = '#ef4444'; // Red
        else if (atsScore < 80) atsRing.style.stroke = '#eab308'; // Yellow
        else atsRing.style.stroke = 'var(--accent)'; // Green/Teal
      }

      // Inject Logs
      const logsContainer = document.getElementById('dynamic-logs-container');
      logsContainer.innerHTML = '';
      parsed.logs.forEach(log => {
        logsContainer.innerHTML += `
            <div class="log-card log-${log.color}">
              <strong>${log.title}</strong>
              <p>${log.text}</p>
            </div>
          `;
      });

      // Inject Pro Tip
      document.getElementById('dynamic-protip-container').innerHTML = `
           <div class="log-card log-outline">
              <strong style="color:#eab308; font-size: 0.8rem; letter-spacing: 0.05em; text-transform: uppercase;">◆ Pro Tip</strong>
              <p style="margin-top:0.5rem;">${parsed.pro_tip}</p>
           </div>
        `;

      // Inject Project & Exp Gaps
      const suggestionsContainer = document.getElementById('dynamic-suggestions-container');
      if (suggestionsContainer && parsed.project_suggestions) {
        suggestionsContainer.innerHTML = '';
        parsed.project_suggestions.forEach(suggestion => {
          suggestionsContainer.innerHTML += `
            <div class="log-card log-outline" style="border-color: rgba(255,100,100,0.5);">
              <strong style="color:#ef4444; font-size: 0.8rem; letter-spacing: 0.05em; text-transform: uppercase;">◆ ${suggestion.title}</strong>
              <p style="margin-top:0.5rem;">${suggestion.description}</p>
            </div>
          `;
        });
      }
    } catch (err) {
      alert("Failed to connect to Gemini or parse JSON. Check console.");
      console.log(err);
    } finally {
      loader.classList.add('hidden');
      regenBtn.disabled = false;
      regenBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
        Regenerate
      `;

      // Re-apply hover listeners for flash highlighting
      document.querySelectorAll('.highlight-ai').forEach(h => {
        h.style.transition = 'background-color 0.5s ease';
      });
    }
  });

  // ----------------------------------------------------
  // SIDEBAR TABS & THEMES
  // ----------------------------------------------------
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => {
        b.classList.remove('active');
        b.style.borderBottomColor = 'transparent';
        b.style.color = 'var(--text-dim)';
      });
      document.querySelectorAll('.tab-content').forEach(c => {
        c.style.display = 'none';
        c.classList.remove('active');
      });

      btn.classList.add('active');
      btn.style.borderBottomColor = 'var(--accent)';
      btn.style.color = 'var(--text-main)';
      const target = document.getElementById(btn.dataset.target);
      target.style.display = 'flex';
      target.classList.add('active');
    });
  });

  const resumeDocument = document.getElementById('resume-document');
  document.querySelectorAll('.template-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.template-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      resumeDocument.className = 'doc-paper ' + card.dataset.theme;
    });
  });

  // ----------------------------------------------------
  // WHITE EXPORT LOGIC
  // ----------------------------------------------------
  document.getElementById('btn-download-pdf').addEventListener('click', () => {
    const originalElement = document.getElementById('resume-document');

    // Apply strict white mode override class directly to the live document to bypass 
    // offscreen rendering bugs and z-index collapsing inside html2canvas.
    originalElement.classList.add('white-export-mode');

    // We use a tiny timeout to ensure the browser has fully recomputed DOM heights 
    // after the CSS class shift before taking the snapshot measurement.
    setTimeout(() => {
      var opt = {
        margin: [0.2, 0], // Top/Bottom margin, Zero side margins (let the DOM handle horizontal padding)
        filename: 'Optimized_Resume.pdf',
        image: { type: 'jpeg', quality: 1.0 },
        html2canvas: { scale: 2, useCORS: true },
        // Use strictly defined 'a4' format to ensure PDF parsing never hacks it into 2 pages accidentally
        jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
      };

      html2pdf().set(opt).from(originalElement).save().then(() => {
        // Strip the white styles immediately after the canvas captures it
        originalElement.classList.remove('white-export-mode');
      });
    }, 50);
  });

  document.getElementById('btn-download-word').addEventListener('click', () => {
    const originalElement = document.getElementById('resume-document');
    const clone = originalElement.cloneNode(true);
    clone.classList.add('white-export-mode');

    // Use outerHTML so we capture the main wrapper too!
    const elementHTML = clone.outerHTML;

    // Embed inline styles to force black text for Microsoft Word interpretation
    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>ExportDoc</title><style>body { background: white; color: black; font-family: sans-serif; }</style></head><body><div style='color: black;'>";
    const footer = "</div></body></html>";
    const sourceHTML = header + elementHTML + footer;

    // Utilize Blob URL instead of Data URI to prevent massive DOM truncation and completely blank downloads
    const blob = new Blob(['\ufeff', sourceHTML], {
      type: 'application/msword;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);

    const fileDownload = document.createElement("a");
    document.body.appendChild(fileDownload);
    fileDownload.href = url;
    fileDownload.download = 'Optimized_Resume.doc';
    fileDownload.click();
    document.body.removeChild(fileDownload);
    URL.revokeObjectURL(url);
  });

});
