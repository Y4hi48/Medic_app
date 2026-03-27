export interface Dictionary {
  locale?: string;
  errors?: {
    general?: string;
  };
  form: {
    validation: {
      required: string;
      invalidEmail: string;
      emailMissingAt: string;
      typeMismatch: string;
      badInput: string;
      stepMismatch: string;
      rangeOverflow: string;
      rangeUnderflow: string;
      tooLong: string;
      tooShort: string;
      patternMismatch: string;
      radioRequired: string;
    };
    loading: string;
  };
  auth: {
    errors: {
      EMAIL_REQUIRED: string;
      INVALID_LOCALE: string;
      USER_NOT_FOUND: string;
      EMAIL_NOT_VERIFIED: string;
      SEND_LINK_FAILED: string;
      EMAIL_ALREADY_REGISTERED: string;
      SENDGRID_CONTACT_FAILED: string;
      UPDATE_USER_FAILED: string;
      REGISTRATION_FAILED: string;
      REGISTRATION_PROCESS_FAILED: string;
      INVALID_CREDENTIALS: string;
    };
  };
  navigation: {
    home: string;
    recentActivities: string;
    settings: string;
    signout: string;
    aiAnalysis: string;
    sidebar: {
      adminDashboard: string;
      userManagement: string;
      managePrompts: string;
      manageTemplates: string;
      aiConfigs: string;
      recentActivities: string;
      documents: string;
      analysis: string;
      connectedObjects: string;
      personalityTests: string;
      radiography: string;
      healthChatbot: string;
      account: string;
      theme: string;
      light: string;
      dark: string;
      language: string;
      shop: string;
      teleconsultation: string;
      virtualCoach: string;
      premium: string;
      newAnalyse: string;
      newAnalyseAnimal: string;
    };
  };
  setPassword: {
    title: string;
    password: string;
    verifyPassword: string;
    submit: string;
    invalidToken: string;
    invalidTokenMessage: string;
    backToSignIn: string;
  };
  signin: {
    title: string;
    useMagicLink: string;
    sendMagicLink: string;
    usePassword: string;
    or: string;
    email: string;
    password: string;
    signIn: string;
    signUpTitle: string;
    signUp: string;
    magicLinkSent: string;
    verifying: string;
    invalidToken: string;
    invalidTokenMessage: string;
    tryAgain: string;
  };
  signup: {
    title: string;
    name: string;
    email: string;
    submit: string;
    signinTitle: string;
    signin: string;
    successMessage: string;
  };
  launchAnalysis: {
    header: {
      title: string;
      timeLabel: string;
      time: string;
    };
    modal: {
      title: string;
      description: string;
      newAnalysis: string;
      resume: string;
    };
    pdf: {
      title: string;
      drag: string;
      upload: string;
      change: string;
      passwordLabel: string;
      passwordDescription: string;
      passwordPlaceholder: string;
      submit: string;
      loading: string;
      errors: {
        selectFile: string;
        reupload: string;
        processing: string;
        passwordRequired: string;
        wrongPassword: string;
      };
    };
    personalInfo: {
      title: string;
      description: string;
      firstname: string;
      firstnameDescription: string;
      lastname: string;
      lastnameDescription: string;
      email: string;
      emailDescription: string;
      confirmEmail: string;
      confirmEmailDescription: string;
      confirm1: string;
      confirm2: string;
      confirm3: string;
      terms: string;
      privacy: string;
      urlTermsUS: string;
      urlTermsEU: string;
      urlPrivacyUS: string;
      urlPrivacyEU: string;
      no: string;
      yes: string;
      termsDescription: string;
      submit: string;
      loading: string;
      back: string;
      resumeDialog: {
        title: string;
        description: string;
        resume: string;
        newSurvey: string;
        date: string;
        status: string;
        payment: string;
        inProgress: string;
        pending: string;
        paid: string;
        unpaid: string;
      };
      errors: {
        emailMismatch: string;
        termsRequired: string;
        createSurvey: string;
        passwordRequired: string;
        missingPdf: string;
      };
    };
    payment: {
      title: string;
      description: string;
      summary: string;
      name: string;
      email: string;
      price: string;
      priceDescriptionUS: string;
      priceDescriptionEU: string;
      submitUS: string;
      submitEU: string;
      loading: string;
      back: string;
      errors: {
        missingInfo: string;
        paymentSession: string;
      };
    };
    stripe: {
      title: string;
      description: string;
    };
    paymentSuccess: {
      title: string;
      description: string;
      attempt: string;
      messages: {
        confirmed: string;
        missingIds: string;
        verificationError: string;
      };
    };
    survey: {
      surveyHeader: {
        description: string;
        time: string;
      };
      step1: {
        title: string;
        reason: string;
        reasonOtherPlaceholder: string;
        sex: string;
        submit: string;
        loading: string;
        back: string;
        options: {
          reasons: {
            routine: string;
            specific: string;
            prenatal: string;
            pregnancy: string;
            other: string;
          };
          gender: {
            female: string;
            male: string;
          };
        };
      };
      step2: {
        title: string;
        age: string;
        agePlaceholder: string;
        height: string;
        heightPlaceholder: string;
        weight: string;
        weightPlaceholder: string;
        submit: string;
        loading: string;
        back: string;
        errors: {
          age: string;
          height: string;
          weight: string;
        };
      };
      step3: {
        title: string;
        smoking: string;
        smokingPlaceholder: string;
        alcohol: string;
        alcoholPlaceholder: string;
        submit: string;
        loading: string;
        back: string;
        options: {
          smoking: {
            none: string;
            occasional: string;
            moderate: string;
            heavy: string;
            other: string;
          };
          alcohol: {
            none: string;
            occasional: string;
            moderate: string;
            heavy: string;
            other: string;
          };
        };
      };
      step4: {
        title: string;
        activity: string;
        activityPlaceholder: string;
        diet: string;
        dietPlaceholder: string;
        submit: string;
        loading: string;
        back: string;
        options: {
          activity: {
            none: string;
            occasional: string;
            moderate: string;
            regular: string;
            other: string;
          };
          diet: {
            none: string;
            yes: string;
          };
        };
      };
      step5: {
        title: string;
        medicalHistory: string;
        medicalHistoryDescription: string;
        medicalHistoryPlaceholder: string;
        familyHistory: string;
        familyHistoryDescription: string;
        familyHistoryPlaceholder: string;
        submit: string;
        loading: string;
        back: string;
        options: {
          yesNo: {
            none: string;
            yes: string;
          };
        };
      };
      step6: {
        title: string;
        medications: string;
        medicationsPlaceholder: string;
        symptoms: string;
        symptomsPlaceholder: string;
        symptomsDescription: string;
        allergie: string;
        allergiePlaceholder: string;
        submit: string;
        loading: string;
        back: string;
        options: {
          yesNo: {
            none: string;
            yes: string;
          };
        };
        errors: {
          medications: string;
          symptoms: string;
          allergie: string;
        };
      };
      errors: {
        missingPayment: string;
        validation: string;
        updateFailed: string;
        missingSurveyId: string;
      };
      success: {
        submitting: {
          title: string;
          description: string;
        };
        title: string;
        description: string;
        personalInfo: {
          title: string;
          reason: string;
          age: string;
          sex: string;
          height: string;
          weight: string;
        };
        lifestyle: {
          title: string;
          smoking: string;
          alcohol: string;
          activity: string;
          diet: string;
        };
        health: {
          title: string;
          medicalHistory: string;
          familyHistory: string;
          medications: string;
          symptoms: string;
          allergie: string;
        };
        nextStep: string;
        nextStepDescription: string;
        submit: string;
        submit2: string;
        errors: {
          missingIds: string;
          missingData: string;
          missingPersonalInfo: string;
          submission: string;
        };
        messages: {
          success: string;
        };
      };
    };
  };
  animalAnalysis: {
    header: {
      title: string;
      timeLabel: string;
      time: string;
    };
    modal: {
      title: string;
      description: string;
      newAnalysis: string;
      resume: string;
    };
    pdf: {
      title: string;
      drag: string;
      upload: string;
      change: string;
      passwordLabel: string;
      passwordDescription: string;
      passwordPlaceholder: string;
      submit: string;
      loading: string;
      errors: {
        selectFile: string;
        reupload: string;
        processing: string;
        passwordRequired: string;
        wrongPassword: string;
      };
    };
    personalInfo: {
      title: string;
      description: string;
      firstname: string;
      firstnameDescription: string;
      lastname: string;
      lastnameDescription: string;
      email: string;
      emailDescription: string;
      confirmEmail: string;
      confirmEmailDescription: string;
      confirm1: string;
      confirm2: string;
      terms: string;
      privacy: string;
      urlTerms: string;
      urlPrivacy: string;
      no: string;
      yes: string;
      termsDescription: string;
      submit: string;
      loading: string;
      back: string;
      resumeDialog: {
        title: string;
        description: string;
        resume: string;
        newSurvey: string;
        date: string;
        status: string;
        payment: string;
        inProgress: string;
        pending: string;
        paid: string;
        unpaid: string;
      };
      errors: {
        emailMismatch: string;
        termsRequired: string;
        createSurvey: string;
        passwordRequired: string;
        missingPdf: string;
      };
    };
    payment: {
      title: string;
      description: string;
      summary: string;
      name: string;
      email: string;
      price: string;
      priceDescription: string;
      submit: string;
      loading: string;
      back: string;
      errors: {
        missingInfo: string;
        paymentSession: string;
      };
    };
    stripe: {
      title: string;
      description: string;
    };
    paymentSuccess: {
      title: string;
      description: string;
      attempt: string;
      messages: {
        confirmed: string;
        missingIds: string;
        verificationError: string;
      };
    };
    survey: {
      surveyHeader: {
        description: string;
        time: string;
      };
      step1: {
        title: string;
        animal: string;
        animalPlaceholder: string;
        race: string;
        racePlaceholder: string;
        submit: string;
        loading: string;
        back: string;
        options: {
          animal: {
            dog: string;
            cat: string;
            other: string;
          };
        };
        errors: {
          animal: string;
          race: string;
        };
      };
      step2: {
        title: string;
        reason: string;
        reasonOtherPlaceholder: string;
        sex: string;
        sexOtherPlaceholder: string;
        submit: string;
        loading: string;
        back: string;
        options: {
          reasons: {
            routine: string;
            symptoms: string;
            disease: string;
            treatment: string;
            emergency: string;
            other: string;
          };
          sex: {
            nonSpayedFemale: string;
            spayedFemale: string;
            nonNeuteredMale: string;
            neuteredMale: string;
            other: string;
          };
        };
        errors: {
          reason: string;
          sex: string;
        };
      };
      step3: {
        title: string;
        age: string;
        agePlaceholder: string;
        weight: string;
        weightPlaceholder: string;
        submit: string;
        loading: string;
        back: string;
        errors: {
          age: string;
          weight: string;
        };
      };
      step4: {
        title: string;
        lifestyle: string;
        lifestyleDescription: string;
        activity: string;
        activityPlaceholder: string;
        diet: string;
        dietPlaceholder: string;
        submit: string;
        loading: string;
        back: string;
        options: {
          lifestyle: {
            indoor: string;
            mixed: string;
            outdoor: string;
            other: string;
          };
          activity: {
            sedentary: string;
            moderate: string;
            active: string;
            work: string;
            other: string;
          };
          diet: {
            none: string;
            yes: string;
          };
        };
        errors: {
          lifestyle: string;
          activity: string;
          diet: string;
        };
      };
      step5: {
        title: string;
        medicalHistory: string;
        medicalHistoryDescription: string;
        medicalHistoryPlaceholder: string;
        submit: string;
        loading: string;
        back: string;
        options: {
          yesNo: {
            none: string;
            yes: string;
          };
        };
        errors: {
          medicalHistory: string;
        };
      };
      step6: {
        title: string;
        medications: string;
        medicationsPlaceholder: string;
        symptoms: string;
        symptomsPlaceholder: string;
        allergies: string;
        allergiesPlaceholder: string;
        submit: string;
        loading: string;
        back: string;
        options: {
          yesNo: {
            none: string;
            yes: string;
          };
        };
        errors: {
          medications: string;
          symptoms: string;
          allergie: string;
        };
      };
      errors: {
        missingPayment: string;
        validation: string;
        updateFailed: string;
        missingSurveyId: string;
      };
      success: {
        submitting: {
          title: string;
          description: string;
        };
        title: string;
        description: string;
        personalInfo: {
          title: string;
          reason: string;
          animal: string;
          race: string;
          age: string;
          sex: string;
          weight: string;
        };
        lifestyle: {
          title: string;
          lifestyle: string;
          activity: string;
          diet: string;
        };
        health: {
          title: string;
          medicalHistory: string;
          familyHistory: string;
          medications: string;
          symptoms: string;
          allergie: string;
        };
        nextStep: string;
        nextStepDescription: string;
        submit: string;
        errors: {
          missingIds: string;
          missingData: string;
          missingPersonalInfo: string;
          submission: string;
        };
        messages: {
          success: string;
        };
      };
    };
  };
  account: {
    page: {
      title: string;
      description: string;
    };
    profile: {
      title: string;
      description: string;
      name: string;
      namePlaceholder: string;
      email: string;
      emailPlaceholder: string;
      saveChanges: string;
      saving: string;
    };
    password: {
      title: string;
      description: string;
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
      passwordPlaceholder: string;
      saveChanges: string;
      saving: string;
      errors: {
        incorrectPassword: string;
      };
    };
    messages: {
      profileSuccess: string;
      profileError: string;
      passwordSuccess: string;
      passwordError: string;
    };
    validation: {
      nameRequired: string;
      invalidEmail: string;
      currentPasswordRequired: string;
      newPasswordRequired: string;
      confirmPasswordRequired: string;
      passwordsDontMatch: string;
    };
  };
  adminPrompt: {
    page: {
      title: string;
    };
    form: {
      prompt: string;
      name: string;
      submit: string;
      submitting: string;
      validation: {
        promptRequired: string;
        nameRequired: string;
      };
      messages: {
        success: string;
        error: string;
      };
    };
  };
  adminUsers: {
    page: {
      title: string;
      description: string;
    };
    table: {
      search: string;
      columns: string;
      noResults: string;
      select: {
        all: string;
        row: string;
      };
      pagination: {
        page: string;
        selected: string;
        firstPage: string;
        previousPage: string;
        nextPage: string;
        lastPage: string;
      };
      headers: {
        name: string;
        email: string;
        role: string;
        status: string;
        joined: string;
      };
      cells: {
        noName: string;
        verified: string;
        unverified: string;
      };
      actions: {
        title: string;
        copyId: string;
        viewDetails: string;
        edit: string;
      };
      messages: {
        idCopied: string;
        idCopyFailed: string;
      };
    };
  };
  adminDashboard: {
    page: {
      title: string;
      description: string;
    };
    cards: {
      totalUsers: string;
      totalSurveys: string;
      completedSurveys: string;
      paidSurveys: string;
    };
    lastUpdated: string;
    seeAll: string;
    timeFormat: {
      minutesAgo: string;
      minuteAgo: string;
      hoursAgo: string;
      hourAgo: string;
      daysAgo: string;
      dayAgo: string;
      justNow: string;
    };
    toasts: {
      interruptSuccess: string;
      interruptError: string;
      retrySuccess: string;
      retryError: string;
      emailSuccess: string;
      emailError: string;
      generalError: string;
      autoFailed: string;
    };
    charts: {
      surveyOverview: {
        title: string;
        description: string;
      };
      userRoles: {
        title: string;
        description: string;
      };
      recentSurveys: {
        title: string;
        description: string;
        table: {
          headers: {
            user: string;
            surveyId: string;
            status: string;
            paymentStatus: string;
            created: string;
            actions: string;
          };
          status: {
            completed: string;
            pending: string;
            in_progress: string;
            in_traitment: string;
            failed: string;
          };
          paymentStatus: {
            paid: string;
            unpaid: string;
            failed: string;
          };
          unknown: string;
          noResults: string;
        };
        actions: {
          viewPdf: string;
          sendEmail: string;
          interruptAnalysis: string;
          retryAnalysis: string;
          analysisInProgress: string;
          analysisStuck: string;
        };
        pdfViewer: {
          title: string;
          description: string;
        };
      };
      surveyStatus: {
        title: string;
        description: string;
      };
    };
  };
  recentActivities: {
    page: {
      title: string;
      description: string;
      noActivities: {
        title: string;
        description: string;
      };
      survey: {
        id: string;
        reason: string;
        created: string;
      };
      document?: {
        title: string;
        uploaded: string;
        deleted?: string;
        deletedTitle?: string;
        defaultName?: string;
      };
    };
  };
  analysis: {
    page: {
      title: string;
      description: string;
      filters: {
        search: string;
        status: {
          all: string;
          label: string;
        };
      };
      launchAnalysis: {
        title: string;
        description: string;
      };
      noAnalysis: {
        title: string;
        description: string;
        action: string;
      };
      survey: {
        id: string;
        created: string;
        reason: string;
        status: {
          completed: string;
          pending: string;
          in_progress: string;
          failed: string;
        };
        patientInfo: {
          title: string;
          name: string;
          age: string;
          sex: string;
          height: string;
          weight: string;
        };
        lifestyle: {
          title: string;
          smoking: string;
          alcohol: string;
          activity: string;
          diet: string;
        };
        medicalHistory: {
          title: string;
          personal: string;
          family: string;
          medications: string;
          symptoms: string;
          allergie: string;
        };
        files: {
          title: string;
          original: string;
          result: string;
        };
        viewDetails: string;
        markerGrid: {
          title: string;
          back: string;
          filter: {
            all: string;
            alert: string;
            warning: string;
            normal: string;
            excellent: string;
          };
          result: string;
          reference: string;
          definition: string;
          status: string;
          interpretation: string;
          viewAllMarkers: string;
          error?: string;
          noData?: string;
        };
        synthesisList: {
          title: string;
          back: string;
          empty?: string;
          filter: {
            all: string;
            normal: string;
            warning: string;
            alert: string;
            attention: string;
            excellent: string;
          };
        };
        wellnessAdviceList: {
          title: string;
          back: string;
          empty?: string;
        };
        actionPlanList: {
          title: string;
          back: string;
          priority: string;
          priorities: {
            high: string;
            medium: string;
            low: string;
          };
          action: string;
          details: string;
          healthGoals: string;
          empty?: string;
        };
        doctorQuestionsList: {
          title: string;
          back: string;
          empty?: string;
        };
      };
    };
  };
  adminPrompts: {
    page: {
      title: string;
      description: string;
      new: string;
      edit: string;
      back: string;
    };
    form: {
      newTitle: string;
      editTitle: string;
      name: string;
      language: string;
      type: string;
      content: string;
      submit: string;
      submitting: string;
      cancel: string;
      create: string;
      update: string;
      format: string;
      languages: {
        [key: string]: string;
      };
      validation: {
        nameRequired: string;
        languageRequired: string;
        typeRequired: string;
        contentRequired: string;
        formatRequired: string;
      };
      messages: {
        success: string;
        error: string;
      };
    };
    preview: {
      copySuccess: string;
      copySelected: string;
      copyFailed: string;
      noContent: string;
      lastUpdated: string;
    };
    table: {
      name: string;
      language: string;
      type: string;
      updatedAt: string;
      actions: string;
      noPrompts: string;
      search: string;
      filterByType: string;
      allTypes: string;
      columns: string;
      noResults: string;
      pagination: {
        showing: string;
        of: string;
        results: string;
        previous: string;
        next: string;
        rowsPerPage: string;
        firstPage: string;
        previousPage: string;
        nextPage: string;
        lastPage: string;
        page: string;
        rowsPerPageOptions: {
          '10': string;
          '20': string;
          '30': string;
          '40': string;
          '50': string;
        };
      };
    };
    actions: {
      view: string;
      edit: string;
      delete: string;
      history: string;
      new: string;
      copyContent: string;
      close: string;
    };
    history: {
      title: string;
      back: string;
      showMore: string;
      showLess: string;
    };
    messages: {
      deleteConfirmation: string;
      deleteError: string;
      deleteSuccess: string;
      idCopied: string;
      copyFailed: string;
      deleteTitle: string;
      cancel: string;
      delete: string;
      contentCopied: string;
    };
  };
  adminAIConfigs: {
    page: {
      title: string;
      description: string;
    };
    actions: {
      new: string;
      edit: string;
      delete: string;
    };
    table: {
      providerName: string;
      modelName: string;
      description: string;
      isActive: string;
      createdAt: string;
      search: string;
      noResults: string;
      totalItems: string;
      previous: string;
      next: string;
    };
    form: {
      providerNamePlaceholder: string;
      modelNamePlaceholder: string;
      descriptionPlaceholder: string;
      apiKeyLabel: string;
      apiKeyPlaceholder: string;
      allFieldsRequired: string;
      updating: string;
      creating: string;
    };
    messages: {
      toggleSuccess: string;
      toggleError: string;
      deleteSuccess: string;
      deleteError: string;
      deleteConfirmation: string;
      deleteTitle: string;
      cancel: string;
      delete: string;
      updateSuccess: string;
      updateError: string;
      createSuccess: string;
      createError: string;
      configurationEnabled: string;
      configurationDisabled: string;
      noDescription: string;
      deleting: string;
    };
  };
  adminOpenRouterConfigs: {
    page: {
      title: string;
      description: string;
    };
    tabs: {
      aiProviders: string;
      openRouter: string;
    };
    sections: {
      aiProvidersSubtitle: string;
    };
    actions: {
      new: string;
      edit: string;
      delete: string;
      addModel: string;
      removeModel: string;
    };
    table: {
      description: string;
      isEnabled: string;
      modelCount: string;
      createdAt: string;
      search: string;
      noResults: string;
      totalItems: string;
      noOpenRouterConfig: string;
      noOpenRouterConfigSubtext: string;
      moreModels: string;
    };
    form: {
      apiKey: string;
      description: string;
      isEnabled: string;
      modelRankings: string;
      modelName: string;
      rank: string;
      apiKeyPlaceholder: string;
      descriptionPlaceholder: string;
      modelNamePlaceholder: string;
      rankPlaceholder: string;
      apiKeyRequired: string;
      atLeastOneModelRequired: string;
      failedToSave: string;
      invalidApiKey: string;
      apiKeyAccessDenied: string;
      tooManyRequests: string;
      unableToVerifyApiKey: string;
      failedToValidateApiKey: string;
    };
    modelRankings: {
      title: string;
      description: string;
      addModel: string;
      removeModel: string;
      moveUp: string;
      moveDown: string;
    };
    messages: {
      createSuccess: string;
      updateSuccess: string;
      deleteSuccess: string;
      deleteConfirmation: string;
      deleteError: string;
      cancel: string;
      delete: string;
      enabledInfo: string;
      modelRankingError: string;
      atLeastOneModel: string;
      deleteTitle: string;
      deleting: string;
      configurationEnabled: string;
      configurationDisabled: string;
      failedToUpdateStatus: string;
    };
  };
  comingSoon: {
    title: string;
    connectedObjects: {
      message: string;
    };
    personalityTests: {
      message: string;
    };
  };
  emails: {
    labels: {
      confirm: string;
      result: string;
      reminder: string;
      feedback: string;
    };
    status: {
      sent: string;
      pending: string;
      failed: string;
      cancelled: string;
    };
    tooltips: {
      confirmEmail: string;
      resultEmail: string;
      reminderEmail: string;
      feedbackEmail: string;
      sentAt: string;
      scheduledFor: string;
      at: string;
    };
    messages: {
      noEmails: string;
    };
  };
  common?: {
    backButton?: string;
    cancelButton?: string;
    // Add other common translations here
  };
  user_documents_page?: {
    title?: string;
    subtitle?: string;
    addDocumentButton?: string;
    searchPlaceholder?: string;
    medicalReports?: string;
    medicalReportsDescription?: string;
    prescriptions?: string;
    prescriptionsDescription?: string;
    medicalImaging?: string;
    medicalImagingDescription?: string;
    labResults?: string;
    labResultsDescription?: string;
    medicalCertificates?: string;
    medicalCertificatesDescription?: string;
    medicalBills?: string;
    medicalBillsDescription?: string;
    immunizationRecords?: string;
    immunizationRecordsDescription?: string;
    referralLetters?: string;
    referralLettersDescription?: string;
    otherDocuments?: string;
    otherDocumentsDescription?: string;
    allCategories?: string;
    allCategoriesDescription?: string;
    uploadModalTitle?: string;
    selectCategoryLabel?: string;
    categoryPlaceholder?: string;
    fileSelectionPrompt?: string;
    selectedFileLabel?: string;
    submitDocumentButton?: string;
    cancelButton?: string;
    noDocumentsInCategory?: string;
    categoryPageSubtitle?: string;
    noDocumentsInCategoryPage?: string;
    noDocumentsInCategoryHint?: string;
    uploadedLabel?: string;
    successUpload?: string;
    errorUploadingFile?: string;
    errorFormValidation?: string;
    errorCategoryNotFound?: string;
    errorNoFileProvided?: string;
    errorNoCategoryProvided?: string;
    errorNoUserProvided?: string;
    errorSavingFile?: string;
    errorSavingMetadata?: string;
    viewAction?: string;
    downloadAction?: string;
    editAction?: string;
    deleteAction?: string;
    confirmDeleteTitle?: string;
    confirmDeleteMessage?: string;
    successDelete?: string;
    loading?: string;
    errorDeletingFile?: string;
    actionsMenu?: string;
    viewAllInCategory?: string;
    documentSingular?: string;
    documentPlural?: string;
    noSearchResultsTitle?: string;
    noSearchResultsDetail?: string;
    // Password-related strings
    passwordLabel?: string;
    passwordDescription?: string;
    passwordPlaceholder?: string;
    passwordRequired?: string;
    passwordIncorrect?: string;
    passwordValidationFailed?: string;
    // PDF Viewer strings
    pdfViewerTitle?: string;
    pdfViewerLoading?: string;
    pdfViewerError?: string;
    pdfViewerOf?: string;
  };
}
