---
published: True
title: '[Nature Biomedical Engineering] Multimodal Clinical AI Needs Traceable Evidence'
author: Cheng Jin
layout: post
group: news
cover: /static/img/news/2026_traceable_evidence/cover.png
oneline_description: 'SmartX Lab’s Comment on multimodal clinical AI has been published in Nature Biomedical Engineering, arguing that every recommendation needs traceable evidence showing what was measured, what is missing and what was estimated.'
last_updated: 2026/12/10
---

<img src="/static/img/news/2026_traceable_evidence/cover.png" alt="Multimodal clinical AI needs traceable evidence, published in Nature Biomedical Engineering" style="width: 100%;"/>

Recently, a Comment from SmartX Lab was published in **<font color="red">Nature Biomedical Engineering</font>** on 10 December 2026. The article, titled "Multimodal clinical AI needs traceable evidence," argues that clinicians need to know what supports each AI recommendation, what information is missing or estimated, and when uncertainty warrants another test or review.

Clinical decisions rarely rest on a single source of information. Clinicians combine imaging, pathology, laboratory results, longitudinal records and molecular findings, often with gaps and uncertainty. Multimodal AI systems can now draw on these sources to support diagnosis, prognosis and treatment. Good performance in a study does not by itself establish that a system will be reliable in clinical care.

The Comment proposes **evidence grounding** as a practical principle: every AI-generated statement that could influence care should have a clear link to its supporting evidence. That link should distinguish patient observations from estimates and external knowledge, and make missing information explicit. The connections should remain visible from data collection through to the clinical decision.

<img src="/static/img/news/2026_traceable_evidence/figure-1.png" alt="Evidence grounding for auditable clinical outputs in multimodal AI" style="width: 100%;"/>

**Figure 1 \| Evidence grounding for auditable clinical outputs in multimodal AI.** **a,** Conventional multimodal AI may produce a prediction, report or recommendation without showing which patient findings or external sources support each statement. **b,** Evidence grounding keeps these links visible as data are collected, interpreted and used in care. The system records where each input came from and whether it was measured, unavailable or estimated. It also links each statement to patient evidence, an estimate or an external source, and checks whether the model reports uncertainty appropriately. Continued monitoring allows the system to be reassessed when data, models or clinical guidance change.

## Introduction

A multimodal model may recommend a treatment from an image, pathology findings, laboratory results and a retrieved clinical guideline. The recommendation can sound coherent even when the biopsy is inadequate, a molecular result is estimated or the guidance concerns a different patient population.

To judge the recommendation, clinicians need to know what was observed, what was estimated and which sources support the proposed action. Conventional quality checks ask whether data are reliable, diagnoses are consistent and predictions are accurate. Those checks remain incomplete if clinicians cannot see what supports each statement, or whether that support is sufficient for the action being proposed.

An image, an assay result, an estimated biomarker and a retrieved guideline do not provide equivalent evidence. Their clinical value depends on how they were obtained, why information is missing and whether a value was measured or estimated.

## Background

The Comment cites studies showing that models can learn associations clinicians cannot see and that may not persist across settings.

One example comes from chest radiographs. Gichoya et al. found that models could infer self-reported race from image signals that radiologists could not identify. Yang et al. then found that methods which improved fairness in one dataset did not reliably retain those gains in external data. Finlayson et al. described more broadly how performance can change when models move between clinical settings.

In multimodal systems, these risks can compound. Missing device information may make an acquisition artefact look like a biological signal. If the reason for an omitted test is not recorded, a model may learn local ordering practices instead of disease severity. Presenting an estimated value as a measurement may lead clinicians to treat synthetic information as patient evidence. Once those distinctions are lost, the source of a failed recommendation becomes difficult to identify and correct.

## What Evidence Grounding Requires

The Comment argues that evidence grounding should keep the distinctions between data sources, measured observations and missing information visible throughout a model's use. Anchoring each input to its source and linking every clinical output back to its supporting evidence makes the basis of a recommendation easier to inspect.

The proposal rests on four requirements.

### 1. Record where clinical data come from

Biology and the circumstances of care both shape what a model observes. Hardware, staining methods, imaging protocols, assay calibration, data processing and institutional practice all leave traces in clinical data.

Data provenance should record the technical, temporal and institutional context in which each item was generated. That includes the acquisition device or laboratory method, imaging protocol, measurement units, processing steps, clinical site and time of acquisition.

These records become useful when they guide evaluation. Performance and calibration should be examined across sites, devices and protocols. If performance changes, developers may need to improve sampling, harmonize inputs, collect additional data or narrow the intended use. Health systems can use the same information to decide when a change in hardware or practice requires focused re-evaluation.

### 2. Make missing information meaningful

A molecular assay may be absent because the tissue sample was insufficient, because the test was contraindicated, because access was limited, because the procedure failed or because the result was unlikely to change management. A missing follow-up scan may indicate clinical stability, loss to follow-up or continued care at another institution.

Treating these situations as a single missing value removes context that may matter for prognosis and clinical decisions. For each clinical input, the authors suggest an evidence state with five candidate categories: measured, structurally unavailable, clinically contraindicated, technically failed and not requested for a documented clinical reason.

These categories are not an established standard. They would need adaptation to each speciality and prospective validation. Their purpose is to distinguish patient observations from events in care and to show how local ordering practices shape the record.

The authors note that modern foundation models often rely on random feature masking during pretraining. Random masking improves tolerance to missing inputs, but it treats missingness as synthetic noise and does not model why the data are absent. Aggregate accuracy on real-world data can therefore be misleading: high performance may come from local practice patterns, not from the pathology the model is meant to detect.

### 3. Keep estimated information in its place

When records are incomplete, developers may use cross-modal synthesis or feature imputation to estimate unavailable information. Such estimates may support hypothesis generation, research with incomplete records or decisions about which test to perform next.

They can also weaken evidence grounding if a synthetic scan, profile or report is presented as a direct patient observation. Clinical systems should therefore keep a clear boundary between measurements and model-generated estimates. The system should mark an imputed value as derived or provisional, display it separately and report uncertainty relevant to the individual patient. The output should say explicitly that no patient-specific measurement was obtained.

Even high-performing imputation models depend on the available inputs, model version and underlying assumptions. If plausible estimates would lead to different clinical actions, the system should prompt direct testing or specialist review. An estimate may help to prioritize testing or generate a hypothesis, but it should not replace a decisive patient-specific measurement.

### 4. Show the evidence behind each clinical claim

Modern clinical AI systems may present predictions as natural language summaries. Fluent language can obscure whether a statement rests on a patient observation, an imputed value or a population statistic.

Evidence grounding therefore requires **claim-level traceability**: each statement should link to the evidence on which it relies. Emerging work suggests the idea is technically feasible. MONET linked 105,550 dermatology images to concepts derived from medical literature, and dermatologist-verified concept scores supported dataset and model auditing. Almanac paired clinical answers with inspectable citations and, in expert evaluation, improved factuality, completeness and safety compared with the same language model without retrieved clinical sources.

Neither study tested downstream clinical decisions or patient outcomes, but both show practical gains in model inspection and source verification.

The authors also propose a dedicated attribution layer in clinical AI outputs. It would show which findings support each statement, what information is missing, where estimates were used and which decision rules or thresholds were applied. A confidence score alone does not show what supports a recommendation. The interface should help clinicians weigh uncertainty against the consequences of acting, waiting or ordering another test.

## Testing Whether Grounding Helps Clinical Decisions

The next question is whether these links improve clinical decisions. Studies should test both whether statements are linked to the correct evidence and whether clinicians can use those links to identify weak support and prevent errors.

They propose three levels of evaluation:

1. Technical tests should confirm that each claim links to the correct source and that measurements remain distinguishable from estimates.
2. Human factors studies should assess whether clinicians can identify missing or conflicting evidence and reject unsupported outputs.
3. Clinical studies should examine decision errors, unnecessary testing, safety events, review time, cognitive burden and patient outcomes.

Evaluators can stress-test these human-AI interactions through counterfactual perturbation analysis: systematically adding, removing or contradicting supporting evidence in otherwise identical clinical cases. If decisions remain unchanged after important evidence is removed, investigators should examine whether the evidence links influenced clinical judgment.

Agentic systems make this harder. They may retrieve records, consult guidelines, suggest diagnostic tests and formulate treatment plans in sequence. A plausible final recommendation can hide an unsupported intermediate step. Evaluation should therefore cover every step in the sequence, and system architectures should enforce step-level attribution and explicit clinician approval before high-stakes actions.

## Monitoring and Governance

Traceability mechanisms must also remain reliable after clinical deployment. Model performance can degrade when a health system updates imaging hardware, laboratory protocols, data processing pipelines or clinical guidelines. Post-deployment monitoring should trigger targeted re-evaluation whenever an update to hardware, protocols or guidelines changes the assumptions behind a model's intended use.

Sustaining evidence grounding over the deployment life cycle requires clear institutional governance. Data stewards maintain source records and definitions of evidence states. Developers document software and knowledge-source versions when they investigate failures. Health systems should appoint clinical owners with explicit authority to restrict or suspend deployment when safety boundaries are breached.

## Limits and Next Steps

Evidence grounding addresses the traceability of clinical claims. It complements, rather than replaces, safeguards for model performance, privacy, fairness and clinical oversight.

The proposal has limits. The five evidence states are a starting point that would need adaptation to each speciality and prospective validation. The cited studies show that claim-level evidence mapping is technically feasible, but they do not establish better clinical decisions or patient outcomes. Prospective studies are needed to determine whether these capabilities help clinicians identify unsupported recommendations and make safer decisions.

---

## Resources

**Paper \|** [Multimodal clinical AI needs traceable evidence](https://www.nature.com/articles/s41551-026-01848-8)

**Journal \|** *Nature Biomedical Engineering* (2026)

**DOI \|** [https://doi.org/10.1038/s41551-026-01848-8](https://doi.org/10.1038/s41551-026-01848-8)

**Authors \|** Cheng Jin and Hao Chen

**Corresponding author \|** Hao Chen, The Hong Kong University of Science and Technology
