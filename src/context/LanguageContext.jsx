import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadJSON, saveJSON } from '../lib/storage';

const LanguageContext = createContext(null);

const STRINGS = {
  en: {
    dashboard: 'Dashboard', submitReport: 'Submit Report', reportTracking: 'Report Tracking',
    analytics: 'Analytics', adminDashboard: 'Admin Dashboard', facilitiesStaff: 'Facilities Staff',
    notifications: 'Notifications', profile: 'Profile', help: 'Help', logout: 'Logout',
    backToSite: 'Back to Site', welcomeBack: 'Welcome back', reportConcern: 'Report a Concern',
    learnMore: 'Learn More', login: 'Login', register: 'Register',
    preferredLanguage: 'Preferred Language', userInformation: 'User Information', fullName: 'Full Name',
    email: 'Email', role: 'Role', changePassword: 'Change Password', notificationSettings: 'Notification Settings',
    reportStatusUpdates: 'Report status updates', newComments: 'New comments on my reports', criticalAlerts: 'Severe report alerts',
    settings: 'Settings', save: 'Save', updatePassword: 'Update Password',
    totalReports: 'Total Reports', pendingReports: 'Open Reports', inProgress: 'In Progress', resolvedReports: 'Resolved Reports',
    newReports: 'New Reports', severeReports: 'Severe Reports', reportsByCategory: 'Reports by Category',
    distributionAcrossConcernTypes: 'Distribution across concern types', damageSeverityDistribution: 'Damage Severity Distribution',
    bySeverityLevel: 'By severity level', monthlySubmissions: 'Monthly Submissions', reportsOverTheYear: 'Reports over the year',
    recentSevereReports: 'Recent Severe Reports', noSevereReports: 'No severe reports right now.', needsReviewAlerts: 'Reports Needing Review',
    possibleDuplicateReports: 'Possible Duplicate Reports', noReviewsNeeded: 'No reports need review.', noPossibleDuplicates: 'No possible duplicates found.',
    delete: 'Delete', deleting: 'Deleting...', confirmDeleteOpenReport: 'Delete open report {id}? This cannot be undone.',
    confirmDelete: 'Confirm delete',
    noEvidenceImages: 'No evidence images attached.', cancel: 'Cancel', saveUpdate: 'Save Update',
    welcomeBackName: 'Welcome back', submitAReport: 'Submit a Report', submitReportDescription: 'Report damaged facilities, equipment problems, or unsafe conditions inside the ICT Building.',
    facilitiesDashboard: 'Facilities Staff Dashboard', facilitiesDashboardSubtitle: 'Manage your assigned repair tasks.',
    assignedToMe: 'Assigned to me', completed: 'Completed', avgRepairTime: 'Avg. Repair Time', assignedReports: 'Assigned Reports',
    view: 'View', evidence: 'Evidence', updateTask: 'Update Task', complete: 'Complete', taskStatus: 'Task Status', repairNotes: 'Repair Notes',
    helpAndSupport: 'Help & Support', helpSubtitle: 'Answers to common questions and ways to reach us.', contactSupport: 'Contact Support',
    howDoISubmit: 'How do I submit a report?', canIEdit: 'Can I edit a report after submitting?', howSeverity: 'How is severity determined?',
    whoSeesAnonymous: 'Who can see anonymous reports?', emergencyHelp: 'What do I do in an emergency?',
    submitReportAnswer: 'Go to Submit Report from the sidebar, fill in the details across each step, and confirm on the review screen.',
    editReportAnswer: 'Reports cannot be edited after submission, but you can add comments with additional information.',
    severityAnswer: 'AI estimates severity from the report details. Staff can review and adjust it during case management.',
    anonymousAnswer: 'Anonymous reports hide your name from staff and admins reviewing the case, though the system still tracks the report internally.',
    emergencyAnswer: 'UD-Fix is for non-emergency facility and safety concerns. For emergencies, contact campus security directly.',
    overview: 'Overview', profileSettings: 'Profile & Settings', settingsSubtitle: 'Manage your account, preferences, and notifications.',
    needHelp: 'Need help?', needHelpDescription: 'Contact the campus facilities team.',
    campusOverview: 'Campus-wide overview of facility reports and trends.', vsLastMonth: 'vs last month', flagged: 'Flagged', duplicateOf: 'of',
    currentPassword: 'Current password', newPassword: 'New password', confirmNewPassword: 'Confirm new password',
    fillPasswordFields: 'Please fill in all password fields.', passwordsDoNotMatch: 'New passwords do not match.', passwordUpdated: 'Password updated successfully.',
    facilitiesOfficeLocation: 'Campus facilities office',
    stepDetails: 'Details', stepLocationOptions: 'Location & Options', stepAIPreview: 'AI Preview', stepReviewSubmit: 'Review & Submit',
    concernTitle: 'Concern Title', concernTitlePlaceholder: 'Example: Damaged ceiling inside the computer laboratory',
    description: 'Description', optional: 'optional', reportDescriptionPlaceholder: 'Describe the issue, its condition, and when it was noticed.', category: 'Category',
    photoUpload: 'Photo Upload', acceptedFormats: 'Accepted formats: JPG, JPEG, PNG. Maximum file size: 5MB.',
    building: 'Building', floor: 'Floor', floorPlaceholder: 'e.g. 2nd Floor', roomArea: 'Room or specific area', roomAreaPlaceholder: 'Computer Laboratory, Classroom, Faculty Room, Hallway, Stairwell, Restroom, Lobby, Network or Server Room, Electrical Room, Other ICT Building Area',
    zone: 'Zone', selectZone: 'Select a zone', selectFloor: 'Select a floor', roomNumberOrArea: 'Room number (if applicable) or specific area',
    roomNumberOrAreaPlaceholder: 'e.g., Room 204, Computer Laboratory, or a nearby area', zoneRequired: 'Please select a zone.',
    selectSeverity: 'Select a severity', severityRequired: 'Please select a severity.',
    zoneHallway: 'Hallway', zoneFrontStair: 'Front Stair', zoneBackStair: 'Back Stair', zoneRestroom: 'Restroom',
    zoneClassrooms: 'Classrooms', zoneFacultyRooms: 'Faculty Rooms', zoneHelpDeskRoom: 'Help Desk Room', zoneICTCBuilding: 'ICTC Building', zoneAdminRooms: 'Admin Rooms',
    additionalLocationDetails: 'Additional location details', locationDetailsPlaceholder: 'Provide any additional context for the exact location.',
    reportAnonymously: 'Report anonymously', anonymityDescription: 'Your identity will not be shown to staff.',
    unavailablePreview: 'AI preview is currently unavailable. You can continue to review the report and submit it manually for assessment.',
    unavailableSuggestions: 'AI suggestions are not available right now, but your report can still be submitted for review.', rerunSuggestion: 'Re-run AI suggestion',
    reviewSubmit: 'Review & Submit', concernTitleLabel: 'Concern title', uploadedPhoto: 'Uploaded photo', attached: 'attached', none: 'None',
    notSpecified: 'Not specified', roomOrArea: 'Room or area', anonymousReporting: 'Anonymous reporting', yes: 'Yes', no: 'No',
    aiSuggestion: 'AI suggestion', accepted: 'Accepted', notAvailable: 'Not available', back: 'Back', continue: 'Continue',
    submitting: 'Submitting...', submitAnotherReport: 'Submit Another Report', reportSubmitted: 'Your report was submitted successfully.',
    reportId: 'Report ID', reportSubmitToast: 'Report {id} submitted successfully.',
    titleRequired: 'Please give your concern a title.', descriptionRequired: 'Please provide a description.', roomRequired: 'Please specify a room or area.',
    clickToUpload: 'Click to upload a photo', imageFormatLimit: 'JPG, JPEG, and PNG up to 5MB', removeImage: 'Remove image',
    analyzingWithAI: 'Analyzing your report with AI...', aiTemporarilyUnavailable: 'AI suggestions are temporarily unavailable. You can continue with review and submit the report manually for staff assessment.',
    aiAssessmentNLP: 'NLP Assessment', nlpModel: 'NLP model',
    generatedByNLP: 'Category and severity are predicted from the report text by the NLP model. Each score is calibrated and compared with its own review threshold. A clear photo can add supporting confidence to severity, but it is not required.',
    uncalibratedModel: 'This model file has no calibration values, so these scores are raw and use a default 70% threshold.',
    predictedCategory: 'Predicted Category', severity: 'Severity', confidence: 'Confidence',
    categoryConfidence: 'Category confidence', severityConfidence: 'Severity confidence',
    needsAtLeast: 'Needs at least {threshold}%', alwaysReviewed: 'Always reviewed by staff', runnerUp: 'Next',
    textModel: 'Text model', photoCheck: 'Photo check', photoSupports: 'Supports (+{boost}%)', photoDiffers: 'Suggests {severity}',
    photoNoIssue: 'No facility issue visible', photoNotAnalyzed: 'Not analyzed',
    detectedLanguage: 'Detected Language', possibleDuplicate: 'Possible Duplicate', similarReportFound: 'Yes, similar report found',
    duplicateCheckUnavailable: 'Could not verify against existing reports. Re-run the assessment to continue.',
    duplicateCheckFailed: 'Could not check for duplicate reports: {error}',
    needsReviewWarning: 'Needs staff review', aiReasoning: 'AI Reasoning',
    reviewLowConfidence: 'Model confidence ({confidence}%) is below {threshold}%.',
    reviewLowCategoryConfidence: 'Category confidence ({confidence}%) is below the model\'s review threshold ({threshold}%).',
    reviewLowSeverityConfidence: 'Severity confidence ({confidence}%) is below the model\'s review threshold ({threshold}%).',
    reviewAlwaysCategory: 'The model is set to send every category prediction to staff review.',
    reviewAlwaysSeverity: 'The model is set to send every severity prediction to staff review.',
    reviewSeverityMismatch: 'The model predicted {model}, but the reporter selected {reporter}.',
    reviewPhotoMismatch: 'The photo suggests {photo}, but the text suggests {model}.',
    categoryFacilityDamage: 'Facility Damage', categoryElectricalIssue: 'Electrical Issue', categoryPlumbingIssue: 'Plumbing Issue',
    categorySanitationConcern: 'Sanitation Concern', categoryClassroomEquipment: 'Classroom Equipment', categoryITEquipment: 'IT Equipment',
    categoryInternetNetwork: 'Internet or Network', categoryAirConditioning: 'Air Conditioning or Ventilation', categorySafetyConcern: 'Safety Concern',
    categoryAccessibilityConcern: 'Accessibility Concern', categoryOther: 'Other',
    severityMild: 'Mild', severityConcerning: 'Concerning', severitySevere: 'Severe',
    statusSubmitted: 'Submitted', statusUnderReview: 'Under Review', statusInProgress: 'In Progress', statusResolved: 'Resolved',
    roleStudent: 'Student', roleAdmin: 'Admin', roleFacilities: 'Facilities Staff',
    monthJan: 'Jan', monthFeb: 'Feb', monthMar: 'Mar', monthApr: 'Apr', monthMay: 'May', monthJun: 'Jun',
    monthJul: 'Jul', monthAug: 'Aug', monthSep: 'Sep', monthOct: 'Oct', monthNov: 'Nov', monthDec: 'Dec',
    caseManagement: 'Case Management', searchPlaceholder: 'Search reports, buildings, categories...',
    reportUpdatedToStatus: 'Report {id} updated to "{status}".', reportMarkedCompleted: 'Report {id} marked as completed.',
    evidenceTitle: 'Evidence', updateTitle: 'Update', repairWorkPlaceholder: 'Describe the repair work done...',
    sample: 'Sample', needsReview: 'Needs review', needsReviewOnly: 'Needs review only', viewDetails: 'View details',
  },
  fil: {
    dashboard: 'Dashboard', submitReport: 'Magsumite ng Ulat', reportTracking: 'Subaybayan ang Ulat',
    analytics: 'Analitika', adminDashboard: 'Dashboard ng Admin', facilitiesStaff: 'Kawani ng Pasilidad',
    notifications: 'Mga Abiso', profile: 'Profile', help: 'Tulong', logout: 'Mag-logout',
    backToSite: 'Bumalik sa Site', welcomeBack: 'Maligayang pagbabalik', reportConcern: 'Mag-ulat ng Isyu',
    learnMore: 'Alamin Pa', login: 'Mag-login', register: 'Magrehistro',
    preferredLanguage: 'Ginustong Wika', userInformation: 'Impormasyon ng User', fullName: 'Buong Pangalan',
    email: 'Email', role: 'Tungkulin', changePassword: 'Baguhin ang Password', notificationSettings: 'Mga Setting ng Notipikasyon',
    reportStatusUpdates: 'Mga update sa status ng ulat', newComments: 'Mga bagong komento sa aking mga ulat', criticalAlerts: 'Mga alerto sa severe na ulat',
    settings: 'Mga Setting', save: 'I-save', updatePassword: 'I-update ang Password',
    totalReports: 'Kabuuang Ulat', pendingReports: 'Bukas na Ulat', inProgress: 'Isinasagawa', resolvedReports: 'Naresolbang Ulat',
    newReports: 'Mga Bagong Ulat', severeReports: 'Mga Malubhang Ulat', reportsByCategory: 'Mga Ulat ayon sa Kategorya',
    distributionAcrossConcernTypes: 'Paghahati ayon sa uri ng alalahanin', damageSeverityDistribution: 'Distribusyon ng Lakas ng Pinsala',
    bySeverityLevel: 'Ayon sa antas ng severity', monthlySubmissions: 'Mga Buwanang Isinumite', reportsOverTheYear: 'Mga ulat sa buong taon',
    recentSevereReports: 'Mga Kamakailang Malubhang Ulat', noSevereReports: 'Walang malubhang ulat sa ngayon.', needsReviewAlerts: 'Mga Ulat na Kailangang Suriin',
    possibleDuplicateReports: 'Posibleng Duplicate na Mga Ulat', noReviewsNeeded: 'Walang ulat na kailangang suriin.', noPossibleDuplicates: 'Walang posibleng duplicate na natagpuan.',
    delete: 'Tanggalin', deleting: 'Tinatanggal...', confirmDeleteOpenReport: 'Tanggalin ang bukas na ulat na {id}? Hindi na ito maibabalik.',
    confirmDelete: 'Kumpirmahin ang pagtanggal',
    noEvidenceImages: 'Walang nakalakip na larawan ng ebidensya.', cancel: 'Kansela', saveUpdate: 'I-save ang Update',
    welcomeBackName: 'Maligayang pagbabalik', submitAReport: 'Mag-submit ng Ulat', submitReportDescription: 'Iulat ang nasirang pasilidad, problema sa kagamitan, o hindi ligtas na kondisyon sa loob ng ICT Building.',
    facilitiesDashboard: 'Dashboard ng Kawani ng Pasilidad', facilitiesDashboardSubtitle: 'Pamahalaan ang mga takdang gawain sa pag-aayos.',
    assignedToMe: 'Inatas sa akin', completed: 'Nakumpleto', avgRepairTime: 'Average na Oras ng Pag-aayos', assignedReports: 'Mga Inatas na Ulat',
    view: 'Tingnan', evidence: 'Ebidensya', updateTask: 'I-update ang Gawain', complete: 'Kumpleto', taskStatus: 'Katayuan ng Gawain', repairNotes: 'Mga Tala sa Pag-aayos',
    helpAndSupport: 'Tulong at Suporta', helpSubtitle: 'Mga sagot sa mga karaniwang tanong at mga paraan para makipag-ugnayan sa amin.', contactSupport: 'Kontakin ang Suporta',
    howDoISubmit: 'Paano ako magse-submit ng ulat?', canIEdit: 'Pwede ko bang i-edit ang ulat pagkatapos i-submit?', howSeverity: 'Paano tinutukoy ang severity?',
    whoSeesAnonymous: 'Sino ang makakakita ng anonymous na ulat?', emergencyHelp: 'Ano ang gagawin ko sa emergency?',
    submitReportAnswer: 'Pumunta sa Magsumite ng Ulat sa sidebar, punan ang mga detalye sa bawat hakbang, at kumpirmahin sa screen ng pagsusuri.',
    editReportAnswer: 'Hindi maaaring i-edit ang ulat pagkatapos isumite, ngunit maaari kang magdagdag ng komento na may karagdagang impormasyon.',
    severityAnswer: 'Tinataya ng AI ang severity batay sa mga detalye ng ulat. Maaaring suriin at baguhin ito ng staff sa case management.',
    anonymousAnswer: 'Ang anonymous na ulat ay itinatago ang iyong pangalan sa staff at admin na nagre-review ng kaso, kahit na ang sistema ay patuloy na nagsusubaybay sa ulat sa loob.',
    emergencyAnswer: 'Ang UD-Fix ay para sa non-emergency na alalahanin sa pasilidad at kaligtasan. Para sa emergency, makipag-ugnayan kaagad sa campus security.',
    overview: 'Pangkalahatang-ideya', profileSettings: 'Profile at Mga Setting', settingsSubtitle: 'Pamahalaan ang iyong account, mga preference, at abiso.',
    needHelp: 'Kailangan ng tulong?', needHelpDescription: 'Makipag-ugnayan sa pangkat ng mga pasilidad ng kampus.',
    campusOverview: 'Pangkalahatang-ideya ng mga ulat at trend tungkol sa pasilidad sa buong campus.', vsLastMonth: 'kumpara noong nakaraang buwan', flagged: 'Minarkahan', duplicateOf: 'ng',
    currentPassword: 'Kasalukuyang password', newPassword: 'Bagong password', confirmNewPassword: 'Kumpirmahin ang bagong password',
    fillPasswordFields: 'Punan ang lahat ng field para sa password.', passwordsDoNotMatch: 'Hindi magkapareho ang mga bagong password.', passwordUpdated: 'Matagumpay na na-update ang password.',
    facilitiesOfficeLocation: 'Opisina ng mga pasilidad ng kampus',
    stepDetails: 'Mga Detalye', stepLocationOptions: 'Lokasyon at Mga Opsyon', stepAIPreview: 'Preview ng AI', stepReviewSubmit: 'Suriin at Isumite',
    concernTitle: 'Pamagat ng Isyu', concernTitlePlaceholder: 'Halimbawa: Sirang kisame sa loob ng computer laboratory',
    description: 'Deskripsyon', optional: 'opsyonal', reportDescriptionPlaceholder: 'Ilarawan ang isyu, kondisyon nito, at kung kailan ito napansin.', category: 'Kategorya',
    photoUpload: 'Mag-upload ng Larawan', acceptedFormats: 'Tinatanggap na format: JPG, JPEG, PNG. Pinakamalaking laki ng file: 5MB.',
    building: 'Gusali', floor: 'Palapag', floorPlaceholder: 'hal. Ikalawang Palapag', roomArea: 'Silid o partikular na lugar', roomAreaPlaceholder: 'Computer Laboratory, Silid-aralan, Faculty Room, Pasilyo, Hagdanan, Palikuran, Lobby, Network o Server Room, Electrical Room, Iba pang lugar sa ICT Building',
    zone: 'Sona', selectZone: 'Pumili ng sona', selectFloor: 'Pumili ng palapag', roomNumberOrArea: 'Numero ng silid (kung mayroon) o partikular na lugar',
    roomNumberOrAreaPlaceholder: 'hal., Silid 204, Computer Laboratory, o kalapit na lugar', zoneRequired: 'Pumili ng sona.',
    selectSeverity: 'Pumili ng antas ng tindi', severityRequired: 'Pumili ng antas ng tindi.',
    zoneHallway: 'Pasilyo', zoneFrontStair: 'Hagdan sa Harap', zoneBackStair: 'Hagdan sa Likod', zoneRestroom: 'Palikuran',
    zoneClassrooms: 'Mga Silid-aralan', zoneFacultyRooms: 'Mga Faculty Room', zoneHelpDeskRoom: 'Silid ng Help Desk', zoneICTCBuilding: 'Gusali ng ICTC', zoneAdminRooms: 'Mga Silid ng Admin',
    additionalLocationDetails: 'Karagdagang detalye ng lokasyon', locationDetailsPlaceholder: 'Magbigay ng karagdagang detalye tungkol sa eksaktong lokasyon.',
    reportAnonymously: 'Mag-ulat nang anonymous', anonymityDescription: 'Hindi ipapakita sa staff ang iyong pagkakakilanlan.',
    unavailablePreview: 'Hindi available sa ngayon ang AI preview. Maaari mong suriin at isumite nang mano-mano ang ulat para masuri.',
    unavailableSuggestions: 'Hindi available sa ngayon ang mga mungkahi ng AI, ngunit maaari pa ring isumite ang iyong ulat para masuri.', rerunSuggestion: 'Ulitin ang mungkahi ng AI',
    reviewSubmit: 'Suriin at Isumite', concernTitleLabel: 'Pamagat ng isyu', uploadedPhoto: 'Na-upload na larawan', attached: 'nakalakip', none: 'Wala',
    notSpecified: 'Hindi tinukoy', roomOrArea: 'Silid o lugar', anonymousReporting: 'Anonymous na pag-uulat', yes: 'Oo', no: 'Hindi',
    aiSuggestion: 'Mungkahi ng AI', accepted: 'Tinanggap', notAvailable: 'Hindi available', back: 'Bumalik', continue: 'Magpatuloy',
    submitting: 'Isinusumite...', submitAnotherReport: 'Magsumite ng Iba Pang Ulat', reportSubmitted: 'Matagumpay na naisumite ang iyong ulat.',
    reportId: 'ID ng Ulat', reportSubmitToast: 'Matagumpay na naisumite ang ulat na {id}.',
    titleRequired: 'Maglagay ng pamagat para sa iyong isyu.', descriptionRequired: 'Maglagay ng deskripsyon.', roomRequired: 'Tukuyin ang silid o lugar.',
    clickToUpload: 'I-click para mag-upload ng larawan', imageFormatLimit: 'JPG, JPEG, at PNG hanggang 5MB', removeImage: 'Alisin ang larawan',
    analyzingWithAI: 'Sinusuri ng AI ang iyong ulat...', aiTemporarilyUnavailable: 'Pansamantalang hindi available ang mga mungkahi ng AI. Maaari mong suriin at isumite ang ulat para masuri ng staff.',
    aiAssessmentNLP: 'Pagsusuri ng NLP', nlpModel: 'NLP model',
    generatedByNLP: 'Hinulaan ng NLP model ang kategorya at tindi mula sa teksto ng ulat. Naka-calibrate ang bawat score at inihahambing ito sa sarili nitong review threshold. Ang malinaw na larawan ay maaaring magdagdag ng kumpiyansa sa tindi, ngunit hindi ito kailangan.',
    uncalibratedModel: 'Walang calibration values ang model file na ito, kaya raw ang mga score at default na 70% ang threshold.',
    predictedCategory: 'Hinulaang Kategorya', severity: 'Antas ng Tindi', confidence: 'Kumpiyansa',
    categoryConfidence: 'Kumpiyansa sa kategorya', severityConfidence: 'Kumpiyansa sa tindi',
    needsAtLeast: 'Kailangan ng hindi bababa sa {threshold}%', alwaysReviewed: 'Laging sinusuri ng staff', runnerUp: 'Kasunod',
    textModel: 'Text model', photoCheck: 'Pagsusuri ng larawan', photoSupports: 'Sumusuporta (+{boost}%)', photoDiffers: 'Ayon sa larawan: {severity}',
    photoNoIssue: 'Walang nakikitang isyu sa pasilidad', photoNotAnalyzed: 'Hindi nasuri',
    detectedLanguage: 'Natukoy na Wika', possibleDuplicate: 'Posibleng Duplicate', similarReportFound: 'Oo, may kahalintulad na ulat',
    duplicateCheckUnavailable: 'Hindi masuri ang mga naunang ulat. Ulitin ang pagsusuri upang magpatuloy.',
    duplicateCheckFailed: 'Hindi nasuri kung may kaparehong ulat: {error}',
    needsReviewWarning: 'Kailangang suriin ng staff', aiReasoning: 'Paliwanag ng AI',
    reviewLowConfidence: 'Mas mababa sa {threshold}% ang kumpiyansa ng model ({confidence}%).',
    reviewLowCategoryConfidence: 'Mas mababa ang kumpiyansa sa kategorya ({confidence}%) kaysa sa review threshold ng model ({threshold}%).',
    reviewLowSeverityConfidence: 'Mas mababa ang kumpiyansa sa tindi ({confidence}%) kaysa sa review threshold ng model ({threshold}%).',
    reviewAlwaysCategory: 'Nakatakda ang model na ipasuri sa staff ang bawat hula ng kategorya.',
    reviewAlwaysSeverity: 'Nakatakda ang model na ipasuri sa staff ang bawat hula ng tindi.',
    reviewSeverityMismatch: 'Hinulaan ng model na {model} ito, ngunit {reporter} ang pinili ng nag-ulat.',
    reviewPhotoMismatch: 'Ayon sa larawan ay {photo}, ngunit ayon sa teksto ay {model}.',
    categoryFacilityDamage: 'Pinsala sa Pasilidad', categoryElectricalIssue: 'Problema sa Kuryente', categoryPlumbingIssue: 'Problema sa Tubero',
    categorySanitationConcern: 'Kalinisan', categoryClassroomEquipment: 'Kagamitan sa Silid-aralan', categoryITEquipment: 'Kagamitang IT',
    categoryInternetNetwork: 'Internet o Network', categoryAirConditioning: 'Aircon o Bentilasyon', categorySafetyConcern: 'Usaping Pangkaligtasan',
    categoryAccessibilityConcern: 'Usaping Accessibility', categoryOther: 'Iba pa',
    severityMild: 'Banayad', severityConcerning: 'Nakababahala', severitySevere: 'Malubha',
    statusSubmitted: 'Naisumite', statusUnderReview: 'Sinusuri', statusInProgress: 'Isinasagawa', statusResolved: 'Nalutas',
    roleStudent: 'Mag-aaral', roleAdmin: 'Admin', roleFacilities: 'Kawani ng Pasilidad',
    monthJan: 'Ene', monthFeb: 'Peb', monthMar: 'Mar', monthApr: 'Abr', monthMay: 'May', monthJun: 'Hun',
    monthJul: 'Hul', monthAug: 'Ago', monthSep: 'Set', monthOct: 'Okt', monthNov: 'Nob', monthDec: 'Dis',
    caseManagement: 'Pamamahala ng Kaso', searchPlaceholder: 'Maghanap ng ulat, gusali, kategorya...',
    reportUpdatedToStatus: 'Na-update ang ulat na {id} sa "{status}".', reportMarkedCompleted: 'Minarkahang kumpleto ang ulat na {id}.',
    evidenceTitle: 'Ebidensya', updateTitle: 'I-update', repairWorkPlaceholder: 'Ilarawan ang ginawang pagkukumpuni...',
    sample: 'Halimbawa', needsReview: 'Kailangang suriin', needsReviewOnly: 'Kailangang suriin lamang', viewDetails: 'Tingnan ang mga detalye',
  },
};

const OPTION_KEYS = {
  'Facility Damage': 'categoryFacilityDamage', 'Electrical Issue': 'categoryElectricalIssue', 'Plumbing Issue': 'categoryPlumbingIssue',
  'Sanitation Concern': 'categorySanitationConcern', 'Classroom Equipment': 'categoryClassroomEquipment', 'IT Equipment': 'categoryITEquipment',
  'Internet or Network': 'categoryInternetNetwork', 'Air Conditioning or Ventilation': 'categoryAirConditioning',
  'Safety Concern': 'categorySafetyConcern', 'Accessibility Concern': 'categoryAccessibilityConcern', Other: 'categoryOther',
  Mild: 'severityMild', Concerning: 'severityConcerning', Severe: 'severitySevere',
  Minor: 'severityMild', Moderate: 'severityConcerning', Major: 'severitySevere', Critical: 'severitySevere',
  Submitted: 'statusSubmitted', 'Under Review': 'statusUnderReview', 'In Progress': 'statusInProgress', Resolved: 'statusResolved',
  student: 'roleStudent', admin: 'roleAdmin', facilities: 'roleFacilities',
  Hallway: 'zoneHallway', 'Front Stair': 'zoneFrontStair', 'Back Stair': 'zoneBackStair', Restroom: 'zoneRestroom',
  Classrooms: 'zoneClassrooms', 'Faculty Rooms': 'zoneFacultyRooms', 'Help Desk Room': 'zoneHelpDeskRoom', 'ICTC Building': 'zoneICTCBuilding', 'Admin Rooms': 'zoneAdminRooms',
};

export function translateOption(value, t) {
  const key = OPTION_KEYS[value];
  return key ? t(key) : value;
}

function fillTemplate(template, values) {
  return Object.entries(values).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value ?? '')),
    template,
  );
}

// Turns one entry of an AI assessment's `reviewReasons` (built in server.js) into a
// sentence for staff and reporters.
export function describeReviewReason(reason, t) {
  switch (reason?.code) {
    case 'low_category_confidence':
      return reason.alwaysReview
        ? t('reviewAlwaysCategory')
        : fillTemplate(t('reviewLowCategoryConfidence'), { confidence: reason.confidence, threshold: reason.threshold });
    case 'low_severity_confidence':
      return reason.alwaysReview
        ? t('reviewAlwaysSeverity')
        : fillTemplate(t('reviewLowSeverityConfidence'), { confidence: reason.confidence, threshold: reason.threshold });
    case 'low_confidence': // reports saved before per-model thresholds
      return fillTemplate(t('reviewLowConfidence'), { confidence: reason.confidence, threshold: reason.threshold });
    case 'severity_mismatch':
      return fillTemplate(t('reviewSeverityMismatch'), {
        model: translateOption(reason.modelSeverity, t),
        reporter: translateOption(reason.reporterSeverity, t),
      });
    case 'photo_mismatch':
      return fillTemplate(t('reviewPhotoMismatch'), {
        photo: translateOption(reason.photoSeverity, t),
        model: translateOption(reason.modelSeverity, t),
      });
    default:
      return null;
  }
}

// "Needs at least 74%", or "Always reviewed" for the notebook's 1.01 (101%) threshold.
export function describeThreshold(threshold, t) {
  if (threshold == null) return null;
  return threshold > 100 ? t('alwaysReviewed') : fillTemplate(t('needsAtLeast'), { threshold });
}

// Short label for the photo check shown next to the confidence score.
export function describePhotoCheck(assessment, t) {
  switch (assessment?.photoCheck) {
    case 'supports':
      return fillTemplate(t('photoSupports'), { boost: assessment.photo?.boost ?? 0 });
    case 'differs':
      return fillTemplate(t('photoDiffers'), { severity: translateOption(assessment.photo?.severity, t) });
    case 'no_issue_visible':
      return t('photoNoIssue');
    default:
      return t('photoNotAnalyzed');
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => loadJSON('language', 'en'));

  useEffect(() => saveJSON('language', lang), [lang]);

  const t = (key) => STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;

  return <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
