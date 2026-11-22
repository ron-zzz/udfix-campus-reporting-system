import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadJSON, saveJSON } from '../lib/storage';

const LanguageContext = createContext(null);

const STRINGS = {
  en: {
    dashboard: 'Dashboard', submitReport: 'Submit Report', reportTracking: 'Report Tracking',
    analytics: 'Analytics', adminDashboard: 'Admin Dashboard',
    notifications: 'Notifications', profile: 'Profile', help: 'Help', logout: 'Logout',
    backToSite: 'Back to Site', welcomeBack: 'Welcome back', reportConcern: 'Report a Concern',
    learnMore: 'Learn More', login: 'Login',
    preferredLanguage: 'Preferred Language', userInformation: 'User Information', fullName: 'Full Name',
    email: 'Email', role: 'Role', changePassword: 'Change Password', notificationSettings: 'Notification Settings',
    reportStatusUpdates: 'Report status updates', newComments: 'New comments on my reports', criticalAlerts: 'Severe report alerts',
    settings: 'Settings', save: 'Save', updatePassword: 'Update Password',
    totalReports: 'Total Reports', pendingReports: 'Open Reports', inProgress: 'In Progress', resolvedReports: 'Resolved Reports',
    severeReports: 'Severe Reports', reportsByCategory: 'Reports by Category',
    distributionAcrossConcernTypes: 'Distribution across concern types', damageSeverityDistribution: 'Damage Severity Distribution',
    bySeverityLevel: 'By severity level', monthlySubmissions: 'Monthly Submissions', reportsOverTheYear: 'Reports over the year',
    recentSevereReports: 'Recent Severe Reports', noSevereReports: 'No severe reports right now.', needsReviewAlerts: 'Reports Needing Review',
    possibleDuplicateReports: 'Possible Duplicate Reports', noReviewsNeeded: 'No reports need review.', noPossibleDuplicates: 'No possible duplicates found.',
    delete: 'Delete', deleting: 'Deleting...', confirmDeleteOpenReport: 'Delete open report {id}? This cannot be undone.',
    confirmDelete: 'Confirm delete',
    noEvidenceImages: 'No evidence images attached.', cancel: 'Cancel',
    welcomeBackName: 'Welcome back', submitAReport: 'Submit a Report', submitReportDescription: 'Report damaged facilities, equipment problems, or unsafe conditions inside the ICTC Building.',
    assignedToMe: 'Assigned to me', completed: 'Completed', avgRepairTime: 'Avg. Repair Time',
    view: 'View', evidence: 'Evidence',
    helpAndSupport: 'Help & Support', helpSubtitle: 'Answers to common questions and ways to reach us.', contactSupport: 'Contact Support',
    howDoISubmit: 'How do I submit a report?', canIEdit: 'Can I edit a report after submitting?', howSeverity: 'How is severity determined?',
    whoSeesAnonymous: 'Who can see anonymous reports?', emergencyHelp: 'What do I do in an emergency?',
    submitReportAnswer: 'Choose Submit Report in the sidebar or on your dashboard, fill in the details across each step, and confirm on the review screen.',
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
    photoUpload: 'Photo Upload', acceptedFormats: 'Accepted formats: JPG, JPEG, PNG. Large photos are resized automatically.',
    building: 'Building', floor: 'Floor', floorPlaceholder: 'e.g. 2nd Floor', roomArea: 'Room or specific area', roomAreaPlaceholder: 'Computer Laboratory, Classroom, Faculty Room, Hallway, Stairwell, Restroom, Lobby, Network or Server Room, Electrical Room, Other ICTC Building Area',
    zone: 'Zone', selectZone: 'Select a zone', selectFloor: 'Select a floor', roomNumberOrArea: 'Room number',
    roomNumberOrAreaPlaceholder: 'e.g., 204', zoneRequired: 'Please select a zone.',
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
    clickToUpload: 'Click to upload a photo', imageFormatLimit: 'JPG, JPEG, and PNG', removeImage: 'Remove image',
    analyzingWithAI: 'Analyzing your report with AI...', aiTemporarilyUnavailable: 'AI suggestions are temporarily unavailable. You can continue with review and submit the report manually for staff assessment.',
    aiAssessmentNLP: 'NLP Assessment', nlpModel: 'NLP model',
    generatedByNLP: 'Category and severity are predicted from the report text by the NLP model. Each score is calibrated and compared with its own review threshold. A clear photo can add supporting confidence to severity, but it is not required.',
    uncalibratedModel: 'This model file has no calibration values, so these scores are raw and use a default 70% threshold.',
    predictedCategory: 'Predicted Category', severity: 'Severity', confidence: 'Confidence',
    categoryConfidence: 'Category confidence', severityConfidence: 'Severity confidence',
    needsAtLeast: 'Needs at least {threshold}%', alwaysReviewed: 'Always reviewed by staff', runnerUp: 'Next',
    textModel: 'Text model', photoCheck: 'Photo check', photoSupports: 'Supports (+{boost}%)', photoDiffers: 'Suggests {severity}',
    photoNoIssue: 'No facility issue visible', photoNotAnalyzed: 'Not analyzed', photoSuspicious: 'Photo may not be genuine',
    photoSource_screenshot: 'a screenshot', photoSource_photo_of_screen: 'a photo of a screen or printout',
    photoSource_stock_or_web_image: 'a stock or downloaded image', photoSource_edited_or_generated: 'an edited or AI-generated image',
    detectedLanguage: 'Detected Language', possibleDuplicate: 'Possible Duplicate', similarReportFound: 'Yes, similar report found',
    duplicateCheckUnavailable: 'Could not check for similar reports. Select “Try again” to continue.',
    duplicateCheckFailed: 'Could not check for duplicate reports: {error}',
    needsReviewWarning: 'Needs staff review', aiReasoning: 'AI Reasoning',
    reviewLowConfidence: 'Model confidence ({confidence}%) is below {threshold}%.',
    reviewLowCategoryConfidence: 'Category confidence ({confidence}%) is below the model\'s review threshold ({threshold}%).',
    reviewLowSeverityConfidence: 'Severity confidence ({confidence}%) is below the model\'s review threshold ({threshold}%).',
    reviewAlwaysCategory: 'The model is set to send every category prediction to staff review.',
    reviewAlwaysSeverity: 'The model is set to send every severity prediction to staff review.',
    reviewSeverityMismatch: 'The model predicted {model}, but the reporter selected {reporter}.',
    reviewPhotoMismatch: 'The photo suggests {photo}, but the text suggests {model}.',
    reviewPhotoReused: 'Photo {photos} matches a photo from an existing report.',
    reviewPhotoAuthenticity: 'Photo {photo} looks like {source}.',
    categoryFacilityDamage: 'Facility Damage', categoryElectricalIssue: 'Electrical Issue', categoryPlumbingIssue: 'Plumbing Issue',
    categorySanitationConcern: 'Sanitation Concern', categoryClassroomEquipment: 'Classroom Equipment', categoryITEquipment: 'IT Equipment',
    categoryInternetNetwork: 'Internet or Network', categoryAirConditioning: 'Air Conditioning or Ventilation', categorySafetyConcern: 'Safety Concern',
    categoryAccessibilityConcern: 'Accessibility Concern', categoryOther: 'Other',
    severityMild: 'Mild', severityConcerning: 'Concerning', severitySevere: 'Severe',
    statusUnderReview: 'Under Review', statusInProgress: 'In Progress', statusResolved: 'Resolved',
    roleStudent: 'Student', roleFaculty: 'Faculty', roleStaff: 'Staff', roleAdmin: 'FMO Admin',
    monthJan: 'Jan', monthFeb: 'Feb', monthMar: 'Mar', monthApr: 'Apr', monthMay: 'May', monthJun: 'Jun',
    monthJul: 'Jul', monthAug: 'Aug', monthSep: 'Sep', monthOct: 'Oct', monthNov: 'Nov', monthDec: 'Dec',
    caseManagement: 'Case Management', searchPlaceholder: 'Search reports, buildings, categories...',
    evidenceTitle: 'Evidence',
    sample: 'Sample', needsReview: 'Needs review', needsReviewOnly: 'Needs review only', viewDetails: 'View details',
    reviewBadgeStudent: 'Being verified', moreReasons: '+{count} more', needReviewSr: 'need review',
    studentReviewTitle: 'Staff will double-check this report',
    studentReviewBody: 'The automatic check wasn\'t fully sure about this report\'s category or severity, so FMO staff will confirm them. Adding details in the comments helps them.',
    addDetails: 'Add details',
    studentReviewNoticeOne: '1 of your reports is being double-checked by staff',
    studentReviewNoticeMany: '{count} of your reports are being double-checked by staff',
    studentReviewNoticeHint: 'Staff will confirm the category and severity. You can add details in each report\'s comments.',
    aiReviewHeading: 'AI review', aiReviewSubtitle: 'Reports the AI flagged for staff to double-check, and why.',
    flaggedOverall: 'Flagged overall', flaggedResolved: 'Flagged and resolved',
    pendingSplitHint: '{underReview} Under Review · {inProgress} In Progress', flaggedRateHint: '{rate}% of all reports',
    flagReasonsTitle: 'Why reports were flagged', flagReasonsSubtitle: 'All flagged reports; each reason counted once per report',
    noFlaggedReports: 'No reports have been flagged yet.',
    pendingBySeverityTitle: 'Pending reviews by severity', pendingBySeveritySubtitle: 'Flagged reports that are not resolved yet',
    noPendingReviews: 'No reports are waiting for review.',
    reasonShort_low_severity_confidence: 'Unsure of severity', reasonShort_low_category_confidence: 'Unsure of category',
    reasonShort_severity_mismatch: 'Reporter disagrees', reasonShort_photo_mismatch: 'Photo disagrees',
    reasonShort_photo_authenticity: 'Photo may not be real', reasonShort_photo_reused: 'Photo reused',
    reasonShort_low_confidence: 'Low confidence (old)',

    // App shell and shared controls
    campus: 'Campus', campusReporting: 'Campus Reporting',
    mainNavigation: 'Main navigation', footerNavigation: 'Footer navigation', openMenu: 'Open menu', closeMenu: 'Close menu',
    quickNavigation: 'Quick navigation', tabHome: 'Home', tabReport: 'Report', tabMyReports: 'My reports', tabAlerts: 'Alerts',
    progressSummary: 'Progress: {status}, step {current} of {total}',
    categoryAndLocation: 'Category & location',
    accountMenu: 'Account menu', skipToContent: 'Skip to main content', logoHome: 'UD-Fix home',
    checkingSignIn: 'Checking your sign-in…', signOutFailed: 'Could not sign out: {error}',
    darkMode: 'Dark mode', switchToDarkMode: 'Switch to dark mode', switchToLightMode: 'Switch to light mode',
    switchLanguage: 'Switch language to {language}',
    notificationsWithUnread: 'Notifications, {count} unread', unread: 'Unread', markAllRead: 'Mark all as read', markAsRead: 'Mark as read',
    noNotifications: 'No notifications yet.', viewAll: 'View all', viewAllCount: 'View all ({count})', fromAuthor: 'From {author}', openReport: 'Open report',
    close: 'Close', dismissNotification: 'Dismiss notification',
    pagination: 'Pagination', previousPage: 'Previous page', nextPage: 'Next page', pageNumber: 'Page {page}',
    status: 'Status', location: 'Location', reporter: 'Reporter', user: 'User', anonymous: 'Anonymous', report: 'Report', actions: 'Actions',
    dateSubmitted: 'Date submitted', saving: 'Saving…', saveChanges: 'Save changes', send: 'Send', sending: 'Sending…', updating: 'Updating…',
    tryAgain: 'Try again', backToHome: 'Back to home', goToDashboard: 'Go to dashboard',
    loadingReports: 'Loading reports…', loadingReport: 'Loading report…', loadingReportData: 'Loading report data…', loadingNotifications: 'Loading notifications…',
    floorFirst: '1st floor', floorSecond: '2nd floor',

    // Sign in and passwords (no registration: admins add accounts)
    dlsudEmailOnly: 'Enter your DLSU-D email (ending in @dlsud.edu.ph).',
    accountsAddedByFmo: 'No account yet? Accounts are added by the FMO; ask them to add you.',
    loginTitle: 'Welcome to UD-Fix', loginSubtitle: 'Sign in with your account to continue.', emailAddress: 'Email address', password: 'Password',
    passwordPlaceholder: 'Enter your password', forgotPassword: 'Forgot password?', rememberMe: 'Remember me', signIn: 'Sign in', signingIn: 'Signing in…',
    adminQuestion: 'Are you an administrator?', adminLoginLink: 'Admin login',
    welcomeToast: 'Welcome to UD-Fix.', passwordRequired: 'Enter your password.',
    adminLoginTitle: 'Administrator login', adminLoginSubtitle: 'Use your administrator account to continue.', adminEmail: 'Administrator email',
    notAnAdmin: 'Not an administrator?', regularLogin: 'Go to the regular login', adminWelcomeToast: 'Signed in as administrator.',
    passwordTooShort: 'Use at least {min} characters.', passwordHint: 'At least {min} characters.',
    confirmPassword: 'Confirm password',
    showPassword: 'Show password',
    resetTitle: 'Reset your password', resetSubtitle: "Enter your email and we'll send you a link to reset your password.",
    sendResetLink: 'Send reset link', checkInbox: 'Check your inbox', resetSentBody: 'If an account exists for {email}, we sent instructions to reset your password.',
    backToLogin: 'Back to login', checkingResetLink: 'Checking your reset link…', resetExpiredTitle: 'Reset link expired',
    resetExpiredSubtitle: 'Request a new password reset link to continue.', requestNewLink: 'Request a new link',
    chooseNewPassword: 'Choose a new password', chooseNewPasswordSubtitle: 'Set a new password for your account.',
    currentPasswordRequired: 'Enter your current password.',
    notFoundBody: "The page you're looking for doesn't exist or has been moved.",

    // Landing page
    navHome: 'Home', navHow: 'How it Works', navAbout: 'About', navFeatures: 'Features',
    heroBadge: 'Campus Safety, Reimagined', heroTitleLead: 'Report Campus Facility Issues', heroTitleAccent: 'Quickly and Safely',
    heroBody: 'UD-Fix helps students, faculty, and staff report damaged facilities and unsafe conditions in seconds with clear updates and faster follow-through.',
    heroPointAnonymous: 'Anonymous reporting', heroPointAI: 'AI assessment',
    mockAlt: 'Example report showing a severe safety concern and its AI suggestion',
    mockRecentReport: 'Recent report', mockReportTitle: 'Loose handrail on the back stairs — ICTC Building',
    howTitle: 'Four simple steps to a safer campus', howBody: 'From the first report to the final confirmation, you can see what is happening and who is taking action.',
    stepLabel: 'Step {number}',
    stepReportTitle: 'Report', stepReportDesc: 'Describe the issue, add its location, and attach a photo. Submit anonymously if you prefer.',
    stepTrackTitle: 'Track', stepTrackDesc: 'Follow each status change and read updates from the staff handling your report.',
    stepResolveTitle: 'Resolve', stepResolveDesc: 'Facilities staff inspect the problem, complete the repair, and attach photos of the finished work.',
    stepConfirmTitle: 'Confirmation', stepConfirmDesc: 'An admin confirms the repair is complete. Review the update and add a comment if anything is still wrong.',
    aboutEyebrow: 'About UD-Fix', aboutTitle: 'A smarter way to keep the campus safe',
    aboutBody: 'UD-Fix is a campus reporting system designed to help students, faculty, and staff flag facility issues, safety hazards, and maintenance concerns quickly and clearly.',
    aboutPoint1: 'Submit reports in under a minute with photos', aboutPoint2: 'AI-assisted damage severity and priority scoring',
    aboutPoint3: 'Track every report from submission to resolution', aboutPoint4: 'Analytics dashboards for administrators and staff',
    statSteps: 'Steps from report to resolution', statCategories: 'Concern categories to choose from',
    statLanguages: 'Languages: English and Filipino', statAvailability: 'Report anytime, from any device',
    featuresEyebrow: 'Key Features', featuresTitle: 'Everything you need to report and respond',
    featuresBody: 'From submitting a concern to confirming the repair, every part of the process stays connected.',
    featureQuickTitle: 'Quick Reporting', featureQuickDesc: 'File a concern with its location, category, and supporting photos.',
    featureAiTitle: 'AI Damage Assessment', featureAiDesc: 'Get an initial estimate of damage type and priority for staff review.',
    featureAnalyticsTitle: 'Analytics Dashboard', featureAnalyticsDesc: 'See recurring concerns, severity levels, and reporting trends.',
    featureNotifyTitle: 'Real-time Notifications', featureNotifyDesc: 'Receive updates when your report changes status or gets assigned.',
    featureAnonTitle: 'Anonymous Reporting', featureAnonDesc: 'Choose to hide your identity from staff reviewing your concern.',
    featureTrackTitle: 'Report Tracking', featureTrackDesc: 'Follow your case from submission through repair and confirmation.',
    ctaTitle: 'Ready to help make campus safer?', ctaBody: 'Report a concern in less than a minute — anonymously if you prefer.',
    explore: 'Explore', emergencyTitle: 'In an emergency',
    footerTagline: 'Report campus facility issues and follow every repair from start to finish.', footerBuiltFor: 'Built for a safer campus.',

    // Dashboards and repair queue
    studentDashboardSubtitle: 'Track your reports and see what staff are doing about them.',
    myRecentReports: 'My recent reports', noReportsYetTitle: "You haven't submitted any reports yet",
    noReportsYetBody: 'Spotted a broken fixture or an unsafe area? Report it and follow the repair here.',
    submitFirstReport: 'Submit your first report', noUnreadNotifications: "You're all caught up. No unread notifications.",
    tipsAndHelp: 'Tips & help', visitHelpCenter: 'Visit Help & Support',
    aiSuggestionsNeedReviewOne: '1 AI suggestion needs staff review', aiSuggestionsNeedReviewMany: '{count} AI suggestions need staff review',
    monthlySubmissionsSubtitle: 'Reports submitted per month', reportsLabel: 'Reports', noChartData: 'No report data to show yet.',
    activeTasks: 'Active tasks', avgRepairTimeHint: 'From submission to resolution', daysValue: '{value} days', lessThanOneDay: 'Under 1 day',
    tabActive: 'Active', tabCompleted: 'Completed', tabAll: 'All', filterTasks: 'Filter tasks',
    reporterPhotos: 'Photos',

    // Analytics
    analyticsSubtitle: 'Insights into campus-wide facility concerns.', mostReportedZones: 'Most reported zones', mostReportedZonesSubtitle: 'Top 5 zones by report count',
    noZoneData: 'No saved reports have a zone yet.', mostCommonIssues: 'Most common issues', mostCommonIssuesSubtitle: 'Top 5 concern categories',
    severityBreakdown: 'Severity breakdown', trendingConcerns: 'Trending campus concerns', trendingConcernsSubtitle: 'Monthly submissions and how categories changed',
    noTrendData: 'No dated reports available for trends.', categoriesCompared: 'Categories: {previous} vs {current}', categoriesLatest: 'Categories in {current}',
    noCategoryTrends: 'No report categories for this period.', trendNew: 'New', reportCount: '{count} reports', reportCountOne: '1 report',

    // Report lists and filters
    reportTrackingStudentSubtitle: "Search, filter, and follow the reports you've submitted.",
    reportTrackingStaffSubtitle: 'Search and filter every report submitted on campus.',
    filters: 'Report filters', searchReports: 'Search reports', searchReportsPlaceholder: 'Search by title, ID, location, or category…',
    filterAll: 'All', sortBy: 'Sort by', sortNewest: 'Newest first', sortOldest: 'Oldest first', sortSeverity: 'Highest severity',
    reportsFoundOne: '1 report found', reportsFoundMany: '{count} reports found', clearFilters: 'Clear filters',
    noReportsMatch: 'No reports match your filters', noReportsMatchBody: 'Try a different search or clear the filters.',
    noReportsAtAll: 'No reports have been submitted yet.',
    photosAttached: 'photos attached', couldNotDeleteReport: 'Could not delete report: {error}',
    deleteFailedFallback: 'The report could not be deleted. Please try again.',

    // Case management
    caseManagementSubtitle: 'Review, prioritize, repair, and resolve every report in one place.', caseTableCaption: 'Reports and their current status',
    manage: 'Manage', resolve: 'Resolve', manageCase: 'Manage {id}', caseUpdated: '{id} updated.', caseResolved: '{id} marked as resolved.',
    resolveCaseTitle: 'Resolve {id}?', resolveCaseBody: 'Mark “{title}” as resolved. The reporter will see the status change and your note.',
    resolutionNote: 'Resolution note', resolutionNotePlaceholder: 'What was fixed, and how?', markResolved: 'Mark as resolved',
    noteForReporter: 'Note for the reporter', noteForReporterHint: 'Posted as a comment on the report.',

    // Report details
    reportInformation: 'Report information', duplicateOfLabel: 'Duplicate of', underReviewShort: 'Under review', evidenceImages: 'Evidence images',
    viewImage: 'View image {name}', openOriginal: 'Open original', aiAssessmentHeading: 'AI assessment', reporterSeverity: "Reporter's severity",
    staffReview: 'Staff review', reviewNeeded: 'Needed', reviewNotNeeded: 'Not needed', photoObservation: 'Photo: {text}',
    noAiAssessment: 'No AI assessment was saved for this report.', aiNeedsStaffReviewBanner: 'The AI suggestion for this report needs staff review.',
    comments: 'Comments', noCommentsYet: 'No comments yet.', addComment: 'Add a comment', addCommentPlaceholder: 'Add a comment or more details…',
    commentShortcutHint: 'Press Ctrl + Enter to send.', reporterRole: 'Reporter', staffRole: 'FMO Admin', anonymousReporter: 'Anonymous reporter',
    statusTimeline: 'Status timeline', manageReport: 'Manage report', reportNotFound: 'Report not found',
    reportNotFoundBody: "It may have been deleted, or you don't have access to it.", backToReports: 'Back to reports',
    timelineDone: 'completed', timelineCurrent: 'current step', timelineUpcoming: 'not reached yet', timelineNotYet: 'Not yet',

    // Report wizard
    reportSteps: 'Report steps', stepOf: 'Step {current} of {total}',
    descriptionHint: 'Include what is damaged, how bad it is, and when you noticed it.',
    categoryHint: 'Pick the closest match. The AI may suggest a better fit.', floorRequired: 'Please select a floor.',
    severityHint: 'How serious is it? Staff use your answer together with the AI suggestion.',
    severityMildHint: 'Minor inconvenience, no safety risk.', severityConcerningHint: 'Affects use of the area; needs attention soon.',
    severitySevereHint: 'Safety risk or major damage; needs urgent action.',
    roomNumberHint: 'Digits only, e.g., 204.',
    roomNumberDisabledHint: 'Only needed for classrooms, faculty rooms, the help desk, and admin rooms. Use the details box below for other areas.',
    aiSuggestionTitle: 'AI suggestion', aiSuggestionIntro: 'Based on your description, the system suggests the following. Staff confirm it before acting.',
    suggestedCategory: 'Suggested category', suggestedSeverity: 'Suggested severity',
    confidenceHigh: 'High', confidenceMedium: 'Medium', confidenceLow: 'Low',
    similarReports: 'Similar reports', noSimilarReports: 'None found', duplicateCheckFailedShort: "Couldn't check",
    similarReportExplain: 'A similar report may already exist for this location. You can still submit; staff will link duplicates together.',
    aiNeedsReviewPlain: 'A staff member will double-check this suggestion before it is used.',
    showTechnicalDetails: 'Show technical details', hideTechnicalDetails: 'Hide technical details',
    aiOverrideNote: 'Items marked “AI suggestion” will be saved with your report. Staff review any disagreement with your choice.',
    aiSuggestedYouChose: 'AI suggestion · you chose {value}', aiAssessmentRow: 'AI assessment', aiApplied: 'Applied',
    viewReport: 'View report', trackMyReports: 'Track my reports', reportSubmittedNext: "You'll get a notification whenever staff update its status.",
    reportSavedNotLoaded: 'The report was saved, but it could not be loaded. Refresh the page to check it.',
    reportSavedImagesFailed: 'Report {id} was saved, but {count} photo(s) could not be uploaded: {error}',
    submitFailed: 'Could not submit the report: {error}',
    fileWrongType: '{name} was skipped: only JPG and PNG images are allowed.', fileProcessFailed: '{name} was skipped: it could not be read. Try a different photo.', preparingPhotos: 'Preparing photos…',
    fileOverLimit: '{name} was skipped: you can attach up to {max} photos.', photoLimitReached: 'Photo limit reached ({max})',
    photosSelected: '{count} of {max} photos',

    // Notifications, profile and help
    notificationsSubtitle: 'Stay updated on your reports and campus activity.', filterNotifications: 'Filter notifications',
    filterUnread: 'Unread', filterUpdates: 'Updates', filterUrgent: 'Urgent', filterResolved: 'Resolved', filterDuplicates: 'Duplicates',
    noNotificationsHere: 'No notifications here.',
    notificationSettingsDescription: 'Choose which notifications you receive. Changes save automatically.',
    statusUpdatesHint: 'When your report is submitted or its status changes.',
    commentsHint: 'When staff comment on one of your reports.',
    severeReportsHint: 'Get an urgent alert when any report is rated Severe.',
    notificationPreferenceFailed: 'Could not save your notification setting: {error}',
    frequentlyAskedQuestions: 'Frequently asked questions',

    // Repair evidence and report drafts
    repairPhotosLabel: 'Photos of the finished work', repairPhotosHint: 'Shown to the reporter as proof of the repair.',
    repairPhotosFailed: '{count} repair photo(s) could not be uploaded: {error}',
    reporterPhotosHeading: 'Photos from the reporter', repairEvidence: 'Repair evidence',
    repairEvidenceHint: 'Photos staff attached when the repair was completed.',
    draftRestored: 'Draft restored', draftRestoredBody: 'We kept what you entered so far. The draft is cleared when you close this tab.',
    draftReattachPhotos: 'Re-attach your {count} photo(s). Photos can’t be saved in a draft.', startOver: 'Start over',

    // Admin report deletion
    deleteReport: 'Delete report', deleteReportTitle: 'Delete {id}?',
    deleteReportBody: 'This permanently deletes “{title}”, including its comments, photos, and status history. This can’t be undone.',
    deleteReasonLabel: 'Reason for the reporter', deleteReasonHint: 'Included in the notification the reporter receives.',
    deleteReasonPlaceholder: 'e.g., Duplicate of another report, or not a facilities issue.',
    reportDeleted: 'Report {id} was deleted.', deleteReportHint: 'Available until repair work starts. The reporter is notified.',
    deletingReport: 'Deleting report…',
    // Second sign-in step, authenticator app and Accounts page
    verifyTitle: 'Confirm it\'s you', verifyButton: 'Continue', verifying: 'Checking…',
    verifyEmailSubtitle: 'We emailed a 6-digit code to {email}. Enter it below.',
    verifyAppSubtitle: 'Enter the 6-digit code from Microsoft Authenticator (or your authenticator app).',
    emailCode: 'Code by email', authenticatorCode: 'Authenticator app code', enterSixDigitCode: 'Enter the 6-digit code.',
    sendingCode: 'Sending a code…', resendCode: 'Send a new code', resendCodeIn: 'Send a new code in {seconds}s',
    useEmailCodeInstead: 'Email me a code instead', useAuthenticatorInstead: 'Use my authenticator app instead',
    checkSpamHint: "Can't find it? Check your Junk or Spam folder. Codes expire after 10 minutes.",
    signOutInstead: 'Sign out', loading: 'Loading…',
    twoStepTitle: 'Two-step verification',
    twoStepIntro: 'After your password, every new sign-in asks for a code. It\'s emailed to your DLSU-D inbox, or you can use Microsoft Authenticator (or another authenticator app) instead.',
    alwaysOn: 'Always on', authenticatorApp: 'Authenticator app (Microsoft Authenticator)', setUpAuthenticator: 'Set up', removeAuthenticator: 'Remove',
    authenticatorStep1: 'Install Microsoft Authenticator on your phone (App Store or Google Play).',
    authenticatorStep2: 'In the app, tap + → Other account (Google, Facebook, etc.), not Work or school account, and scan this QR code.',
    authenticatorStep3: 'Enter the 6-digit code the app shows.',
    authenticatorQrAlt: 'QR code to add UD-Fix to your authenticator app',
    authenticatorSecretHint: "Can't scan it? Enter this key instead:",
    turnOnAuthenticator: 'Turn on', removeAuthenticatorHint: 'To remove it, enter a current code from your authenticator app.',
    authenticatorAdded: 'Authenticator app added. You can use it at your next sign-in.',
    authenticatorRemoved: 'Authenticator app removed. Sign-ins will use email codes.',
    checkingInviteLink: 'Checking your invite link…',
    inviteExpiredTitle: 'Invite link expired', inviteExpiredSubtitle: 'Ask the FMO to send you a new invite.',
    setPasswordTitle: 'Set your password', setPasswordSubtitle: 'Choose a password for {email}. You\'ll use it with a code each time you sign in.',
    setPasswordButton: 'Set password',
    accounts: 'Accounts', accountsSubtitle: 'Invite DLSU-D accounts and see who has access.',
    inviteAccount: 'Invite someone', inviteAccountHint: 'They get an email at their DLSU-D address with a link to set their own password. Opening it proves the address is real.',
    nameRequired: 'Enter their full name.', accountLabel: 'Label', makeAdmin: 'FMO admin',
    makeAdminHint: 'Can manage every report and invite accounts.',
    sendInvite: 'Send invite', sendingInvite: 'Sending…', resendInvite: 'Resend invite', inviteSent: 'Invite sent to {email}.',
    allAccounts: 'All accounts', noAccounts: 'No accounts yet', account: 'Account', lastSignIn: 'Last sign-in', never: 'Never',
    accountActive: 'Active', accountInvited: 'Invited', usesAuthenticator: 'Uses an authenticator app',
  },
  fil: {
    dashboard: 'Dashboard', submitReport: 'Magsumite ng Ulat', reportTracking: 'Subaybayan ang Ulat',
    analytics: 'Analitika', adminDashboard: 'Dashboard ng Admin',
    notifications: 'Mga Abiso', profile: 'Profile', help: 'Tulong', logout: 'Mag-logout',
    backToSite: 'Bumalik sa Site', welcomeBack: 'Maligayang pagbabalik', reportConcern: 'Mag-ulat ng Isyu',
    learnMore: 'Alamin Pa', login: 'Mag-login',
    preferredLanguage: 'Ginustong Wika', userInformation: 'Impormasyon ng User', fullName: 'Buong Pangalan',
    email: 'Email', role: 'Tungkulin', changePassword: 'Baguhin ang Password', notificationSettings: 'Mga Setting ng Notipikasyon',
    reportStatusUpdates: 'Mga update sa status ng ulat', newComments: 'Mga bagong komento sa aking mga ulat', criticalAlerts: 'Mga alerto sa severe na ulat',
    settings: 'Mga Setting', save: 'I-save', updatePassword: 'I-update ang Password',
    totalReports: 'Kabuuang Ulat', pendingReports: 'Bukas na Ulat', inProgress: 'Isinasagawa', resolvedReports: 'Naresolbang Ulat',
    severeReports: 'Mga Malubhang Ulat', reportsByCategory: 'Mga Ulat ayon sa Kategorya',
    distributionAcrossConcernTypes: 'Paghahati ayon sa uri ng alalahanin', damageSeverityDistribution: 'Distribusyon ng Lakas ng Pinsala',
    bySeverityLevel: 'Ayon sa antas ng severity', monthlySubmissions: 'Mga Buwanang Isinumite', reportsOverTheYear: 'Mga ulat sa buong taon',
    recentSevereReports: 'Mga Kamakailang Malubhang Ulat', noSevereReports: 'Walang malubhang ulat sa ngayon.', needsReviewAlerts: 'Mga Ulat na Kailangang Suriin',
    possibleDuplicateReports: 'Posibleng Duplicate na Mga Ulat', noReviewsNeeded: 'Walang ulat na kailangang suriin.', noPossibleDuplicates: 'Walang posibleng duplicate na natagpuan.',
    delete: 'Tanggalin', deleting: 'Tinatanggal...', confirmDeleteOpenReport: 'Tanggalin ang bukas na ulat na {id}? Hindi na ito maibabalik.',
    confirmDelete: 'Kumpirmahin ang pagtanggal',
    noEvidenceImages: 'Walang nakalakip na larawan ng ebidensya.', cancel: 'Kansela',
    welcomeBackName: 'Maligayang pagbabalik', submitAReport: 'Mag-submit ng Ulat', submitReportDescription: 'Iulat ang nasirang pasilidad, problema sa kagamitan, o hindi ligtas na kondisyon sa loob ng ICTC Building.',
    assignedToMe: 'Inatas sa akin', completed: 'Nakumpleto', avgRepairTime: 'Average na Oras ng Pag-aayos',
    view: 'Tingnan', evidence: 'Ebidensya',
    helpAndSupport: 'Tulong at Suporta', helpSubtitle: 'Mga sagot sa mga karaniwang tanong at mga paraan para makipag-ugnayan sa amin.', contactSupport: 'Kontakin ang Suporta',
    howDoISubmit: 'Paano ako magse-submit ng ulat?', canIEdit: 'Pwede ko bang i-edit ang ulat pagkatapos i-submit?', howSeverity: 'Paano tinutukoy ang severity?',
    whoSeesAnonymous: 'Sino ang makakakita ng anonymous na ulat?', emergencyHelp: 'Ano ang gagawin ko sa emergency?',
    submitReportAnswer: 'Piliin ang Magsumite ng Ulat sa sidebar o sa iyong dashboard, punan ang mga detalye sa bawat hakbang, at kumpirmahin sa screen ng pagsusuri.',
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
    photoUpload: 'Mag-upload ng Larawan', acceptedFormats: 'Tinatanggap na format: JPG, JPEG, PNG. Awtomatikong pinapaliit ang malalaking larawan.',
    building: 'Gusali', floor: 'Palapag', floorPlaceholder: 'hal. Ikalawang Palapag', roomArea: 'Silid o partikular na lugar', roomAreaPlaceholder: 'Computer Laboratory, Silid-aralan, Faculty Room, Pasilyo, Hagdanan, Palikuran, Lobby, Network o Server Room, Electrical Room, Iba pang lugar sa ICTC Building',
    zone: 'Sona', selectZone: 'Pumili ng sona', selectFloor: 'Pumili ng palapag', roomNumberOrArea: 'Numero ng silid',
    roomNumberOrAreaPlaceholder: 'hal., 204', zoneRequired: 'Pumili ng sona.',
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
    clickToUpload: 'I-click para mag-upload ng larawan', imageFormatLimit: 'JPG, JPEG, at PNG', removeImage: 'Alisin ang larawan',
    analyzingWithAI: 'Sinusuri ng AI ang iyong ulat...', aiTemporarilyUnavailable: 'Pansamantalang hindi available ang mga mungkahi ng AI. Maaari mong suriin at isumite ang ulat para masuri ng staff.',
    aiAssessmentNLP: 'Pagsusuri ng NLP', nlpModel: 'NLP model',
    generatedByNLP: 'Hinulaan ng NLP model ang kategorya at tindi mula sa teksto ng ulat. Naka-calibrate ang bawat score at inihahambing ito sa sarili nitong review threshold. Ang malinaw na larawan ay maaaring magdagdag ng kumpiyansa sa tindi, ngunit hindi ito kailangan.',
    uncalibratedModel: 'Walang calibration values ang model file na ito, kaya raw ang mga score at default na 70% ang threshold.',
    predictedCategory: 'Hinulaang Kategorya', severity: 'Antas ng Tindi', confidence: 'Kumpiyansa',
    categoryConfidence: 'Kumpiyansa sa kategorya', severityConfidence: 'Kumpiyansa sa tindi',
    needsAtLeast: 'Kailangan ng hindi bababa sa {threshold}%', alwaysReviewed: 'Laging sinusuri ng staff', runnerUp: 'Kasunod',
    textModel: 'Text model', photoCheck: 'Pagsusuri ng larawan', photoSupports: 'Sumusuporta (+{boost}%)', photoDiffers: 'Ayon sa larawan: {severity}',
    photoNoIssue: 'Walang nakikitang isyu sa pasilidad', photoNotAnalyzed: 'Hindi nasuri', photoSuspicious: 'Maaaring hindi tunay ang larawan',
    photoSource_screenshot: 'screenshot', photoSource_photo_of_screen: 'litrato ng screen o printout',
    photoSource_stock_or_web_image: 'stock o na-download na larawan', photoSource_edited_or_generated: 'na-edit o AI-generated na larawan',
    detectedLanguage: 'Natukoy na Wika', possibleDuplicate: 'Posibleng Duplicate', similarReportFound: 'Oo, may kahalintulad na ulat',
    duplicateCheckUnavailable: 'Hindi masuri ang mga kahalintulad na ulat. Piliin ang “Subukang muli” para magpatuloy.',
    duplicateCheckFailed: 'Hindi nasuri kung may kaparehong ulat: {error}',
    needsReviewWarning: 'Kailangang suriin ng staff', aiReasoning: 'Paliwanag ng AI',
    reviewLowConfidence: 'Mas mababa sa {threshold}% ang kumpiyansa ng model ({confidence}%).',
    reviewLowCategoryConfidence: 'Mas mababa ang kumpiyansa sa kategorya ({confidence}%) kaysa sa review threshold ng model ({threshold}%).',
    reviewLowSeverityConfidence: 'Mas mababa ang kumpiyansa sa tindi ({confidence}%) kaysa sa review threshold ng model ({threshold}%).',
    reviewAlwaysCategory: 'Nakatakda ang model na ipasuri sa staff ang bawat hula ng kategorya.',
    reviewAlwaysSeverity: 'Nakatakda ang model na ipasuri sa staff ang bawat hula ng tindi.',
    reviewSeverityMismatch: 'Hinulaan ng model na {model} ito, ngunit {reporter} ang pinili ng nag-ulat.',
    reviewPhotoMismatch: 'Ayon sa larawan ay {photo}, ngunit ayon sa teksto ay {model}.',
    reviewPhotoReused: 'Ang larawan {photos} ay kapareho ng larawan sa isang naunang ulat.',
    reviewPhotoAuthenticity: 'Mukhang {source} ang larawan {photo}.',
    categoryFacilityDamage: 'Pinsala sa Pasilidad', categoryElectricalIssue: 'Problema sa Kuryente', categoryPlumbingIssue: 'Problema sa Tubero',
    categorySanitationConcern: 'Kalinisan', categoryClassroomEquipment: 'Kagamitan sa Silid-aralan', categoryITEquipment: 'Kagamitang IT',
    categoryInternetNetwork: 'Internet o Network', categoryAirConditioning: 'Aircon o Bentilasyon', categorySafetyConcern: 'Usaping Pangkaligtasan',
    categoryAccessibilityConcern: 'Usaping Accessibility', categoryOther: 'Iba pa',
    severityMild: 'Banayad', severityConcerning: 'Nakababahala', severitySevere: 'Malubha',
    statusUnderReview: 'Sinusuri', statusInProgress: 'Isinasagawa', statusResolved: 'Nalutas',
    roleStudent: 'Mag-aaral', roleFaculty: 'Guro', roleStaff: 'Kawani', roleAdmin: 'FMO Admin',
    monthJan: 'Ene', monthFeb: 'Peb', monthMar: 'Mar', monthApr: 'Abr', monthMay: 'May', monthJun: 'Hun',
    monthJul: 'Hul', monthAug: 'Ago', monthSep: 'Set', monthOct: 'Okt', monthNov: 'Nob', monthDec: 'Dis',
    caseManagement: 'Pamamahala ng Kaso', searchPlaceholder: 'Maghanap ng ulat, gusali, kategorya...',
    evidenceTitle: 'Ebidensya',
    sample: 'Halimbawa', needsReview: 'Kailangang suriin', needsReviewOnly: 'Kailangang suriin lamang', viewDetails: 'Tingnan ang mga detalye',
    reviewBadgeStudent: 'Bine-verify ng staff', moreReasons: '+{count} pa', needReviewSr: 'kailangang suriin',
    studentReviewTitle: 'Susuriing muli ng staff ang ulat na ito',
    studentReviewBody: 'Hindi lubos na sigurado ang awtomatikong pagsusuri sa kategorya o tindi ng ulat na ito, kaya kukumpirmahin ito ng FMO staff. Makakatulong ang pagdagdag ng detalye sa mga komento.',
    addDetails: 'Magdagdag ng detalye',
    studentReviewNoticeOne: '1 sa iyong mga ulat ay sinusuring muli ng staff',
    studentReviewNoticeMany: '{count} sa iyong mga ulat ang sinusuring muli ng staff',
    studentReviewNoticeHint: 'Kukumpirmahin ng staff ang kategorya at tindi. Maaari kang magdagdag ng detalye sa mga komento ng bawat ulat.',
    aiReviewHeading: 'Pagsusuri ng AI', aiReviewSubtitle: 'Mga ulat na ipinasuri ng AI sa staff, at kung bakit.',
    flaggedOverall: 'Kabuuang na-flag', flaggedResolved: 'Na-flag at nalutas',
    pendingSplitHint: '{underReview} Sinusuri · {inProgress} Isinasagawa', flaggedRateHint: '{rate}% ng lahat ng ulat',
    flagReasonsTitle: 'Bakit na-flag ang mga ulat', flagReasonsSubtitle: 'Lahat ng na-flag na ulat; bawat dahilan ay binibilang nang isang beses bawat ulat',
    noFlaggedReports: 'Wala pang na-flag na ulat.',
    pendingBySeverityTitle: 'Naghihintay na pagsusuri ayon sa tindi', pendingBySeveritySubtitle: 'Mga na-flag na ulat na hindi pa nalulutas',
    noPendingReviews: 'Walang ulat na naghihintay ng pagsusuri.',
    reasonShort_low_severity_confidence: 'Alanganing tindi', reasonShort_low_category_confidence: 'Alanganing kategorya',
    reasonShort_severity_mismatch: 'Salungat ang nag-ulat', reasonShort_photo_mismatch: 'Salungat ang larawan',
    reasonShort_photo_authenticity: 'Duda sa larawan', reasonShort_photo_reused: 'Naulit na larawan',
    reasonShort_low_confidence: 'Mababang kumpiyansa',

    // App shell and shared controls
    campus: 'Kampus', campusReporting: 'Pag-uulat sa Kampus',
    mainNavigation: 'Pangunahing nabigasyon', footerNavigation: 'Nabigasyon sa footer', openMenu: 'Buksan ang menu', closeMenu: 'Isara ang menu',
    quickNavigation: 'Mabilis na nabigasyon', tabHome: 'Home', tabReport: 'Mag-ulat', tabMyReports: 'Aking ulat', tabAlerts: 'Abiso',
    progressSummary: 'Progreso: {status}, hakbang {current} sa {total}',
    categoryAndLocation: 'Kategorya at lokasyon',
    accountMenu: 'Menu ng account', skipToContent: 'Lumaktaw sa pangunahing nilalaman', logoHome: 'Home ng UD-Fix',
    checkingSignIn: 'Sinusuri ang iyong pag-sign in…', signOutFailed: 'Hindi makapag-sign out: {error}',
    darkMode: 'Dark mode', switchToDarkMode: 'Lumipat sa dark mode', switchToLightMode: 'Lumipat sa light mode',
    switchLanguage: 'Palitan ang wika sa {language}',
    notificationsWithUnread: 'Mga abiso, {count} ang hindi pa nababasa', unread: 'Hindi pa nababasa', markAllRead: 'Markahang nabasa lahat', markAsRead: 'Markahang nabasa',
    noNotifications: 'Wala pang abiso.', viewAll: 'Tingnan lahat', viewAllCount: 'Tingnan lahat ({count})', fromAuthor: 'Mula kay {author}', openReport: 'Buksan ang ulat',
    close: 'Isara', dismissNotification: 'Isara ang abiso',
    pagination: 'Mga pahina', previousPage: 'Nakaraang pahina', nextPage: 'Susunod na pahina', pageNumber: 'Pahina {page}',
    status: 'Status', location: 'Lokasyon', reporter: 'Nag-ulat', user: 'User', anonymous: 'Anonymous', report: 'Ulat', actions: 'Mga aksyon',
    dateSubmitted: 'Petsa ng pagsumite', saving: 'Sine-save…', saveChanges: 'I-save ang mga pagbabago', send: 'Ipadala', sending: 'Ipinapadala…', updating: 'Ina-update…',
    tryAgain: 'Subukang muli', backToHome: 'Bumalik sa home', goToDashboard: 'Pumunta sa dashboard',
    loadingReports: 'Nilo-load ang mga ulat…', loadingReport: 'Nilo-load ang ulat…', loadingReportData: 'Nilo-load ang datos ng ulat…', loadingNotifications: 'Nilo-load ang mga abiso…',
    floorFirst: 'Unang palapag', floorSecond: 'Ikalawang palapag',

    // Sign in and passwords (no registration: admins add accounts)
    dlsudEmailOnly: 'Ilagay ang iyong DLSU-D email (nagtatapos sa @dlsud.edu.ph).',
    accountsAddedByFmo: 'Wala pang account? Ang FMO ang nagdaragdag ng mga account; hilingin sa kanila na idagdag ka.',
    loginTitle: 'Maligayang pagdating sa UD-Fix', loginSubtitle: 'Mag-sign in gamit ang iyong account para magpatuloy.', emailAddress: 'Email address', password: 'Password',
    passwordPlaceholder: 'Ilagay ang iyong password', forgotPassword: 'Nakalimutan ang password?', rememberMe: 'Tandaan ako', signIn: 'Mag-sign in', signingIn: 'Nagsa-sign in…',
    adminQuestion: 'Ikaw ba ay administrator?', adminLoginLink: 'Admin login',
    welcomeToast: 'Maligayang pagdating sa UD-Fix.', passwordRequired: 'Ilagay ang iyong password.',
    adminLoginTitle: 'Login ng Administrator', adminLoginSubtitle: 'Gamitin ang iyong administrator account para magpatuloy.', adminEmail: 'Email ng administrator',
    notAnAdmin: 'Hindi administrator?', regularLogin: 'Pumunta sa regular na login', adminWelcomeToast: 'Naka-sign in bilang administrator.',
    passwordTooShort: 'Gumamit ng hindi bababa sa {min} na karakter.', passwordHint: 'Hindi bababa sa {min} na karakter.',
    confirmPassword: 'Kumpirmahin ang password',
    showPassword: 'Ipakita ang password',
    resetTitle: 'I-reset ang iyong password', resetSubtitle: 'Ilagay ang iyong email at padadalhan ka namin ng link para i-reset ang password.',
    sendResetLink: 'Ipadala ang reset link', checkInbox: 'Tingnan ang iyong inbox',
    resetSentBody: 'Kung may account para sa {email}, nagpadala kami ng mga tagubilin para i-reset ang password.',
    backToLogin: 'Bumalik sa login', checkingResetLink: 'Sinusuri ang iyong reset link…', resetExpiredTitle: 'Nag-expire na ang reset link',
    resetExpiredSubtitle: 'Humiling ng bagong reset link para magpatuloy.', requestNewLink: 'Humiling ng bagong link',
    chooseNewPassword: 'Pumili ng bagong password', chooseNewPasswordSubtitle: 'Magtakda ng bagong password para sa iyong account.',
    currentPasswordRequired: 'Ilagay ang iyong kasalukuyang password.',
    notFoundBody: 'Wala ang pahinang hinahanap mo, o inilipat na ito.',

    // Landing page
    navHome: 'Home', navHow: 'Paano Ito Gumagana', navAbout: 'Tungkol', navFeatures: 'Mga Tampok',
    heroBadge: 'Mas Ligtas na Kampus', heroTitleLead: 'Iulat ang mga Problema sa Pasilidad ng Kampus', heroTitleAccent: 'nang Mabilis at Ligtas',
    heroBody: 'Tinutulungan ng UD-Fix ang mga mag-aaral, guro, at kawani na iulat ang sirang pasilidad at hindi ligtas na kondisyon sa ilang segundo, may malinaw na update at mas mabilis na aksyon.',
    heroPointAnonymous: 'Anonymous na pag-uulat', heroPointAI: 'Pagsusuri ng AI',
    mockAlt: 'Halimbawa ng ulat na may malubhang alalahanin sa kaligtasan at mungkahi ng AI',
    mockRecentReport: 'Kamakailang ulat', mockReportTitle: 'Maluwag na hawakan sa likurang hagdan — ICTC Building',
    howTitle: 'Apat na simpleng hakbang tungo sa mas ligtas na kampus',
    howBody: 'Mula sa unang ulat hanggang sa huling kumpirmasyon, makikita mo kung ano ang nangyayari at sino ang kumikilos.',
    stepLabel: 'Hakbang {number}',
    stepReportTitle: 'Iulat', stepReportDesc: 'Ilarawan ang isyu, ilagay ang lokasyon, at maglakip ng larawan. Maaari kang mag-ulat nang anonymous.',
    stepTrackTitle: 'Subaybayan', stepTrackDesc: 'Sundan ang bawat pagbabago ng status at basahin ang mga update mula sa staff na humahawak sa iyong ulat.',
    stepResolveTitle: 'Ayusin', stepResolveDesc: 'Sinusuri ng facilities staff ang problema, inaayos ito, at naglalakip ng larawan ng natapos na gawa.',
    stepConfirmTitle: 'Kumpirmasyon', stepConfirmDesc: 'Kinukumpirma ng admin na tapos na ang pag-aayos. Basahin ang update at magkomento kung may problema pa.',
    aboutEyebrow: 'Tungkol sa UD-Fix', aboutTitle: 'Mas matalinong paraan para panatilihing ligtas ang kampus',
    aboutBody: 'Ang UD-Fix ay sistema ng pag-uulat sa kampus na tumutulong sa mga mag-aaral, guro, at kawani na iulat nang mabilis at malinaw ang mga isyu sa pasilidad, panganib sa kaligtasan, at pangangailangan sa maintenance.',
    aboutPoint1: 'Magsumite ng ulat na may larawan sa loob ng wala pang isang minuto', aboutPoint2: 'Pagtatasa ng AI sa tindi ng pinsala at prayoridad',
    aboutPoint3: 'Subaybayan ang bawat ulat mula pagsumite hanggang malutas', aboutPoint4: 'Mga dashboard ng analitika para sa mga administrator at staff',
    statSteps: 'Hakbang mula ulat hanggang malutas', statCategories: 'Kategorya ng alalahanin na mapagpipilian',
    statLanguages: 'Wika: English at Filipino', statAvailability: 'Mag-ulat anumang oras, sa anumang device',
    featuresEyebrow: 'Mga Pangunahing Tampok', featuresTitle: 'Lahat ng kailangan para mag-ulat at tumugon',
    featuresBody: 'Mula sa pagsusumite ng alalahanin hanggang sa pagkumpirma ng pag-aayos, konektado ang bawat bahagi ng proseso.',
    featureQuickTitle: 'Mabilis na Pag-uulat', featureQuickDesc: 'Mag-ulat ng alalahanin kasama ang lokasyon, kategorya, at mga larawan.',
    featureAiTitle: 'Pagsusuri ng AI sa Pinsala', featureAiDesc: 'Makakuha ng paunang tantya ng uri ng pinsala at prayoridad para masuri ng staff.',
    featureAnalyticsTitle: 'Dashboard ng Analitika', featureAnalyticsDesc: 'Tingnan ang mga paulit-ulit na alalahanin, antas ng tindi, at trend ng pag-uulat.',
    featureNotifyTitle: 'Mga Abiso sa Real-time', featureNotifyDesc: 'Makatanggap ng update kapag nagbago ang status ng iyong ulat o naitalaga ito.',
    featureAnonTitle: 'Anonymous na Pag-uulat', featureAnonDesc: 'Piliing itago ang iyong pagkakakilanlan sa staff na nagre-review ng iyong alalahanin.',
    featureTrackTitle: 'Pagsubaybay sa Ulat', featureTrackDesc: 'Sundan ang iyong kaso mula pagsumite hanggang pag-aayos at kumpirmasyon.',
    ctaTitle: 'Handa ka na bang tumulong para sa mas ligtas na kampus?', ctaBody: 'Mag-ulat ng alalahanin sa loob ng wala pang isang minuto — nang anonymous kung gusto mo.',
    explore: 'Galugarin', emergencyTitle: 'Kapag may emergency',
    footerTagline: 'Iulat ang mga isyu sa pasilidad ng kampus at sundan ang bawat pag-aayos mula simula hanggang matapos.',
    footerBuiltFor: 'Ginawa para sa mas ligtas na kampus.',

    // Dashboards and repair queue
    studentDashboardSubtitle: 'Subaybayan ang iyong mga ulat at tingnan ang ginagawa ng staff tungkol dito.',
    myRecentReports: 'Aking mga kamakailang ulat', noReportsYetTitle: 'Wala ka pang naisusumiteng ulat',
    noReportsYetBody: 'May napansin kang sira o hindi ligtas na lugar? Iulat ito at sundan dito ang pag-aayos.',
    submitFirstReport: 'Isumite ang iyong unang ulat', noUnreadNotifications: 'Wala kang hindi pa nababasang abiso.',
    tipsAndHelp: 'Mga tip at tulong', visitHelpCenter: 'Pumunta sa Tulong at Suporta',
    aiSuggestionsNeedReviewOne: '1 mungkahi ng AI ang kailangang suriin ng staff', aiSuggestionsNeedReviewMany: '{count} mungkahi ng AI ang kailangang suriin ng staff',
    monthlySubmissionsSubtitle: 'Bilang ng ulat na isinumite bawat buwan', reportsLabel: 'Mga ulat', noChartData: 'Wala pang datos ng ulat na maipapakita.',
    activeTasks: 'Aktibong gawain', avgRepairTimeHint: 'Mula pagsumite hanggang malutas', daysValue: '{value} araw', lessThanOneDay: 'Wala pang 1 araw',
    tabActive: 'Aktibo', tabCompleted: 'Nakumpleto', tabAll: 'Lahat', filterTasks: 'I-filter ang mga gawain',
    reporterPhotos: 'Mga larawan',

    // Analytics
    analyticsSubtitle: 'Mga insight tungkol sa mga alalahanin sa pasilidad sa buong kampus.', mostReportedZones: 'Mga sonang may pinakamaraming ulat',
    mostReportedZonesSubtitle: 'Nangungunang 5 sona ayon sa bilang ng ulat',
    noZoneData: 'Wala pang naka-save na ulat na may sona.', mostCommonIssues: 'Mga pinakakaraniwang isyu', mostCommonIssuesSubtitle: 'Nangungunang 5 kategorya ng alalahanin',
    severityBreakdown: 'Hati ayon sa tindi', trendingConcerns: 'Mga trending na alalahanin sa kampus', trendingConcernsSubtitle: 'Buwanang pagsumite at pagbabago ng mga kategorya',
    noTrendData: 'Walang ulat na may petsa para sa trend.', categoriesCompared: 'Mga kategorya: {previous} kumpara sa {current}', categoriesLatest: 'Mga kategorya sa {current}',
    noCategoryTrends: 'Walang kategorya ng ulat sa panahong ito.', trendNew: 'Bago', reportCount: '{count} ulat', reportCountOne: '1 ulat',

    // Report lists and filters
    reportTrackingStudentSubtitle: 'Maghanap, mag-filter, at sundan ang mga ulat na isinumite mo.',
    reportTrackingStaffSubtitle: 'Maghanap at mag-filter sa lahat ng ulat na isinumite sa kampus.',
    filters: 'Mga filter ng ulat', searchReports: 'Maghanap ng ulat', searchReportsPlaceholder: 'Maghanap ayon sa pamagat, ID, lokasyon, o kategorya…',
    filterAll: 'Lahat', sortBy: 'Ayusin ayon sa', sortNewest: 'Pinakabago muna', sortOldest: 'Pinakaluma muna', sortSeverity: 'Pinakamalubha muna',
    reportsFoundOne: '1 ulat ang nakita', reportsFoundMany: '{count} ulat ang nakita', clearFilters: 'I-clear ang mga filter',
    noReportsMatch: 'Walang ulat na tugma sa iyong mga filter', noReportsMatchBody: 'Subukan ang ibang paghahanap o i-clear ang mga filter.',
    noReportsAtAll: 'Wala pang naisusumiteng ulat.',
    photosAttached: 'larawang nakalakip', couldNotDeleteReport: 'Hindi matanggal ang ulat: {error}',
    deleteFailedFallback: 'Hindi matanggal ang ulat. Pakisubukang muli.',

    // Case management
    caseManagementSubtitle: 'Suriin, unahin, ayusin, at lutasin ang bawat ulat sa iisang lugar.', caseTableCaption: 'Mga ulat at ang kasalukuyang status ng mga ito',
    manage: 'Pamahalaan', resolve: 'Lutasin', manageCase: 'Pamahalaan ang {id}', caseUpdated: 'Na-update ang {id}.', caseResolved: 'Minarkahang nalutas ang {id}.',
    resolveCaseTitle: 'Lutasin ang {id}?', resolveCaseBody: 'Markahang nalutas ang “{title}”. Makikita ng nag-ulat ang pagbabago ng status at ang iyong tala.',
    resolutionNote: 'Tala sa paglutas', resolutionNotePlaceholder: 'Ano ang inayos, at paano?', markResolved: 'Markahang nalutas',
    noteForReporter: 'Tala para sa nag-ulat', noteForReporterHint: 'Ipo-post bilang komento sa ulat.',

    // Report details
    reportInformation: 'Impormasyon ng ulat', duplicateOfLabel: 'Duplicate ng', underReviewShort: 'Sinusuri', evidenceImages: 'Mga larawan ng ebidensya',
    viewImage: 'Tingnan ang larawang {name}', openOriginal: 'Buksan ang orihinal', aiAssessmentHeading: 'Pagsusuri ng AI', reporterSeverity: 'Tindi ayon sa nag-ulat',
    staffReview: 'Pagsusuri ng staff', reviewNeeded: 'Kailangan', reviewNotNeeded: 'Hindi kailangan', photoObservation: 'Larawan: {text}',
    noAiAssessment: 'Walang naka-save na pagsusuri ng AI para sa ulat na ito.', aiNeedsStaffReviewBanner: 'Kailangang suriin ng staff ang mungkahi ng AI para sa ulat na ito.',
    comments: 'Mga komento', noCommentsYet: 'Wala pang komento.', addComment: 'Magdagdag ng komento', addCommentPlaceholder: 'Magdagdag ng komento o karagdagang detalye…',
    commentShortcutHint: 'Pindutin ang Ctrl + Enter para ipadala.', reporterRole: 'Nag-ulat', staffRole: 'FMO Admin', anonymousReporter: 'Anonymous na nag-ulat',
    statusTimeline: 'Timeline ng status', manageReport: 'Pamahalaan ang ulat', reportNotFound: 'Hindi nakita ang ulat',
    reportNotFoundBody: 'Maaaring natanggal na ito, o wala kang access dito.', backToReports: 'Bumalik sa mga ulat',
    timelineDone: 'tapos na', timelineCurrent: 'kasalukuyang hakbang', timelineUpcoming: 'hindi pa naaabot', timelineNotYet: 'Hindi pa',

    // Report wizard
    reportSteps: 'Mga hakbang ng ulat', stepOf: 'Hakbang {current} sa {total}',
    descriptionHint: 'Isama kung ano ang sira, gaano kalala, at kailan mo ito napansin.',
    categoryHint: 'Piliin ang pinakamalapit. Maaaring magmungkahi ang AI ng mas angkop.', floorRequired: 'Pumili ng palapag.',
    severityHint: 'Gaano ito kalala? Ginagamit ng staff ang sagot mo kasama ng mungkahi ng AI.',
    severityMildHint: 'Maliit na abala, walang panganib.', severityConcerningHint: 'Naaapektuhan ang paggamit ng lugar; kailangang asikasuhin agad.',
    severitySevereHint: 'Panganib sa kaligtasan o malaking pinsala; kailangan ng agarang aksyon.',
    roomNumberHint: 'Numero lamang, hal. 204.',
    roomNumberDisabledHint: 'Para lang sa mga silid-aralan, faculty room, help desk, at admin room. Gamitin ang kahon ng detalye sa ibaba para sa ibang lugar.',
    aiSuggestionTitle: 'Mungkahi ng AI', aiSuggestionIntro: 'Batay sa iyong paglalarawan, ito ang mungkahi ng sistema. Kinukumpirma ito ng staff bago kumilos.',
    suggestedCategory: 'Mungkahing kategorya', suggestedSeverity: 'Mungkahing tindi',
    confidenceHigh: 'Mataas', confidenceMedium: 'Katamtaman', confidenceLow: 'Mababa',
    similarReports: 'Kahalintulad na ulat', noSimilarReports: 'Walang nakita', duplicateCheckFailedShort: 'Hindi nasuri',
    similarReportExplain: 'Maaaring may kahalintulad nang ulat para sa lokasyong ito. Maaari ka pa ring magsumite; pagsasamahin ng staff ang mga duplicate.',
    aiNeedsReviewPlain: 'Susuriin muna ng staff ang mungkahing ito bago gamitin.',
    showTechnicalDetails: 'Ipakita ang mga teknikal na detalye', hideTechnicalDetails: 'Itago ang mga teknikal na detalye',
    aiOverrideNote: 'Ang mga markang “Mungkahi ng AI” ang ise-save kasama ng iyong ulat. Susuriin ng staff kung hindi ito tugma sa iyong pinili.',
    aiSuggestedYouChose: 'Mungkahi ng AI · ang pinili mo: {value}', aiAssessmentRow: 'Pagsusuri ng AI', aiApplied: 'Ginamit',
    viewReport: 'Tingnan ang ulat', trackMyReports: 'Subaybayan ang aking mga ulat', reportSubmittedNext: 'Makakatanggap ka ng abiso tuwing ia-update ng staff ang status nito.',
    reportSavedNotLoaded: 'Na-save ang ulat, ngunit hindi ito ma-load. I-refresh ang pahina para tingnan ito.',
    reportSavedImagesFailed: 'Na-save ang ulat na {id}, ngunit {count} larawan ang hindi na-upload: {error}',
    submitFailed: 'Hindi maisumite ang ulat: {error}',
    fileWrongType: 'Nilaktawan ang {name}: JPG at PNG lang ang tinatanggap.', fileProcessFailed: 'Nilaktawan ang {name}: hindi ito mabasa. Subukan ang ibang larawan.', preparingPhotos: 'Inihahanda ang mga larawan…',
    fileOverLimit: 'Nilaktawan ang {name}: hanggang {max} larawan lang ang maaaring ilakip.', photoLimitReached: 'Naabot na ang limitasyon ng larawan ({max})',
    photosSelected: '{count} sa {max} larawan',

    // Notifications, profile and help
    notificationsSubtitle: 'Manatiling updated sa iyong mga ulat at aktibidad sa kampus.', filterNotifications: 'I-filter ang mga abiso',
    filterUnread: 'Hindi pa nababasa', filterUpdates: 'Mga update', filterUrgent: 'Apurahan', filterResolved: 'Nalutas', filterDuplicates: 'Mga duplicate',
    noNotificationsHere: 'Walang abiso rito.',
    notificationSettingsDescription: 'Piliin kung aling mga abiso ang matatanggap mo. Awtomatikong nase-save ang mga pagbabago.',
    statusUpdatesHint: 'Kapag naipasa ang iyong ulat o nagbago ang status nito.',
    commentsHint: 'Kapag nagkomento ang staff sa isa sa iyong mga ulat.',
    severeReportsHint: 'Makatanggap ng apurahang alerto kapag may ulat na na-rate bilang Severe.',
    notificationPreferenceFailed: 'Hindi na-save ang iyong setting ng abiso: {error}',
    frequentlyAskedQuestions: 'Mga madalas itanong',

    // Repair evidence and report drafts
    repairPhotosLabel: 'Mga larawan ng natapos na gawa', repairPhotosHint: 'Makikita ito ng nag-ulat bilang patunay ng pag-aayos.',
    repairPhotosFailed: 'Hindi na-upload ang {count} larawan ng pag-aayos: {error}',
    reporterPhotosHeading: 'Mga larawan mula sa nag-ulat', repairEvidence: 'Ebidensya ng pag-aayos',
    repairEvidenceHint: 'Mga larawang inilakip ng staff nang matapos ang pag-aayos.',
    draftRestored: 'Naibalik ang draft', draftRestoredBody: 'Itinabi namin ang nailagay mo. Mabubura ang draft kapag isinara mo ang tab na ito.',
    draftReattachPhotos: 'Ilakip muli ang iyong {count} larawan. Hindi naise-save ang mga larawan sa draft.', startOver: 'Magsimulang muli',

    // Admin report deletion
    deleteReport: 'Tanggalin ang ulat', deleteReportTitle: 'Tanggalin ang {id}?',
    deleteReportBody: 'Permanenteng matatanggal ang “{title}”, kasama ang mga komento, larawan, at kasaysayan ng status nito. Hindi na ito maibabalik.',
    deleteReasonLabel: 'Dahilan para sa nag-ulat', deleteReasonHint: 'Isasama ito sa abisong matatanggap ng nag-ulat.',
    deleteReasonPlaceholder: 'hal., Duplicate ng ibang ulat, o hindi isyu sa pasilidad.',
    reportDeleted: 'Natanggal ang ulat na {id}.', deleteReportHint: 'Magagawa ito hanggang magsimula ang pag-aayos. Aabisuhan ang nag-ulat.',
    deletingReport: 'Tinatanggal ang ulat…',
    // Ikalawang hakbang sa pag-sign in, authenticator app at pahina ng mga Account
    verifyTitle: 'Kumpirmahin na ikaw ito', verifyButton: 'Magpatuloy', verifying: 'Sinusuri…',
    verifyEmailSubtitle: 'Nagpadala kami ng 6-digit na code sa {email}. Ilagay ito sa ibaba.',
    verifyAppSubtitle: 'Ilagay ang 6-digit na code mula sa Microsoft Authenticator (o sa iyong authenticator app).',
    emailCode: 'Code sa email', authenticatorCode: 'Code mula sa authenticator app', enterSixDigitCode: 'Ilagay ang 6-digit na code.',
    sendingCode: 'Nagpapadala ng code…', resendCode: 'Magpadala ng bagong code', resendCodeIn: 'Magpadala ng bagong code sa loob ng {seconds}s',
    useEmailCodeInstead: 'I-email na lang ang code', useAuthenticatorInstead: 'Gamitin ang authenticator app',
    checkSpamHint: 'Hindi mo makita? Tingnan ang Junk o Spam folder. Nag-e-expire ang code pagkalipas ng 10 minuto.',
    signOutInstead: 'Mag-sign out', loading: 'Naglo-load…',
    twoStepTitle: 'Two-step verification',
    twoStepIntro: 'Pagkatapos ng password, hihingi ng code ang bawat bagong pag-sign in. Ipinapadala ito sa iyong DLSU-D inbox, o puwede kang gumamit ng Microsoft Authenticator (o ibang authenticator app).',
    alwaysOn: 'Laging naka-on', authenticatorApp: 'Authenticator app (Microsoft Authenticator)', setUpAuthenticator: 'I-set up', removeAuthenticator: 'Alisin',
    authenticatorStep1: 'I-install ang Microsoft Authenticator sa iyong phone (App Store o Google Play).',
    authenticatorStep2: 'Sa app, i-tap ang + → Other account (Google, Facebook, etc.), hindi Work or school account, at i-scan ang QR code na ito.',
    authenticatorStep3: 'Ilagay ang 6-digit na code na ipinapakita ng app.',
    authenticatorQrAlt: 'QR code para idagdag ang UD-Fix sa iyong authenticator app',
    authenticatorSecretHint: 'Hindi ma-scan? Ilagay na lang ang key na ito:',
    turnOnAuthenticator: 'I-on', removeAuthenticatorHint: 'Para alisin ito, ilagay ang kasalukuyang code mula sa iyong authenticator app.',
    authenticatorAdded: 'Naidagdag ang authenticator app. Magagamit mo ito sa susunod mong pag-sign in.',
    authenticatorRemoved: 'Inalis ang authenticator app. Email code na ang gagamitin sa pag-sign in.',
    checkingInviteLink: 'Sinusuri ang iyong invite link…',
    inviteExpiredTitle: 'Nag-expire na ang invite link', inviteExpiredSubtitle: 'Hilingin sa FMO na padalhan ka ng bagong invite.',
    setPasswordTitle: 'Itakda ang iyong password', setPasswordSubtitle: 'Pumili ng password para sa {email}. Gagamitin mo ito kasama ng code tuwing mag-sign in.',
    setPasswordButton: 'Itakda ang password',
    accounts: 'Mga Account', accountsSubtitle: 'Mag-imbita ng DLSU-D account at tingnan kung sino ang may access.',
    inviteAccount: 'Mag-imbita', inviteAccountHint: 'Makakatanggap sila ng email sa kanilang DLSU-D address na may link para magtakda ng sariling password. Pinatutunayan nito na totoo ang address.',
    nameRequired: 'Ilagay ang kanilang buong pangalan.', accountLabel: 'Label', makeAdmin: 'FMO admin',
    makeAdminHint: 'Kayang pamahalaan ang lahat ng ulat at mag-imbita ng account.',
    sendInvite: 'Ipadala ang invite', sendingInvite: 'Ipinapadala…', resendInvite: 'Ipadala muli', inviteSent: 'Naipadala ang invite sa {email}.',
    allAccounts: 'Lahat ng account', noAccounts: 'Wala pang account', account: 'Account', lastSignIn: 'Huling pag-sign in', never: 'Hindi pa',
    accountActive: 'Aktibo', accountInvited: 'Inimbitahan', usesAuthenticator: 'Gumagamit ng authenticator app',
  },
};

const OPTION_KEYS = {
  'Facility Damage': 'categoryFacilityDamage', 'Electrical Issue': 'categoryElectricalIssue', 'Plumbing Issue': 'categoryPlumbingIssue',
  'Sanitation Concern': 'categorySanitationConcern', 'Classroom Equipment': 'categoryClassroomEquipment', 'IT Equipment': 'categoryITEquipment',
  'Internet or Network': 'categoryInternetNetwork', 'Air Conditioning or Ventilation': 'categoryAirConditioning',
  'Safety Concern': 'categorySafetyConcern', 'Accessibility Concern': 'categoryAccessibilityConcern', Other: 'categoryOther',
  Mild: 'severityMild', Concerning: 'severityConcerning', Severe: 'severitySevere',
  Minor: 'severityMild', Moderate: 'severityConcerning', Major: 'severitySevere', Critical: 'severitySevere',
  'Under Review': 'statusUnderReview', 'In Progress': 'statusInProgress', Resolved: 'statusResolved',
  student: 'roleStudent', faculty: 'roleFaculty', staff: 'roleStaff', admin: 'roleAdmin',
  Hallway: 'zoneHallway', 'Front Stair': 'zoneFrontStair', 'Back Stair': 'zoneBackStair', Restroom: 'zoneRestroom',
  Classrooms: 'zoneClassrooms', 'Faculty Rooms': 'zoneFacultyRooms', 'Help Desk Room': 'zoneHelpDeskRoom', 'ICTC Building': 'zoneICTCBuilding', 'Admin Rooms': 'zoneAdminRooms',
  '1st floor': 'floorFirst', '2nd floor': 'floorSecond',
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
    case 'photo_reused': // added in SubmitReport.jsx from find_reused_report_photos()
      return fillTemplate(t('reviewPhotoReused'), {
        photos: (Array.isArray(reason.photos) ? reason.photos : []).join(', '),
      });
    case 'photo_authenticity':
      return (Array.isArray(reason.photos) ? reason.photos : [])
        .map((entry) => fillTemplate(t('reviewPhotoAuthenticity'), {
          photo: entry.index,
          source: t(`photoSource_${entry.source}`),
        }))
        .join(' ') || null;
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
    case 'suspicious':
      return t('photoSuspicious');
    default:
      return t('photoNotAnalyzed');
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => (loadJSON('language', 'en') === 'fil' ? 'fil' : 'en'));

  useEffect(() => {
    saveJSON('language', lang);
    document.documentElement.lang = lang === 'fil' ? 'fil' : 'en';
  }, [lang]);

  // t('key') or t('key', { name: value }) to fill {name} placeholders.
  const t = useCallback((key, values) => {
    const text = STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
    return values ? fillTemplate(text, values) : text;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
