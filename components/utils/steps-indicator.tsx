"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/lang/language-provider";
import { Dictionary } from "@/types/dictionary";

export function StepsIndicator({ dict, isProtectedRoute = false }: { dict: Dictionary, isProtectedRoute?: boolean }) {
  const { locale } = useLanguage();

  const steps = [
    { path: isProtectedRoute ? `/${locale}/analysis/launch-analysis/survey/step1` : `/${locale}/launch-analysis/survey/step1`, label: dict?.launchAnalysis.survey.step1.title },
    { path: isProtectedRoute ? `/${locale}/analysis/launch-analysis/survey/step2` : `/${locale}/launch-analysis/survey/step2`, label: dict?.launchAnalysis.survey.step2.title },
    { path: isProtectedRoute ? `/${locale}/analysis/launch-analysis/survey/step3` : `/${locale}/launch-analysis/survey/step3`, label: dict?.launchAnalysis.survey.step3.title },
    { path: isProtectedRoute ? `/${locale}/analysis/launch-analysis/survey/step4` : `/${locale}/launch-analysis/survey/step4`, label: dict?.launchAnalysis.survey.step4.title },
    { path: isProtectedRoute ? `/${locale}/analysis/launch-analysis/survey/step5` : `/${locale}/launch-analysis/survey/step5`, label: dict?.launchAnalysis.survey.step5.title },
    { path: isProtectedRoute ? `/${locale}/analysis/launch-analysis/survey/step6` : `/${locale}/launch-analysis/survey/step6`, label: dict?.launchAnalysis.survey.step6.title },
  ];
  const router = useRouter();
  const pathname = usePathname();
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const currentStepIndex = steps.findIndex((step) => pathname && step.path === pathname);

  // Load completed steps on mount
  useEffect(() => {
    const loadCompletedSteps = () => {
      const completed: number[] = [];
      steps.forEach((step, index) => {
        const stepData = localStorage.getItem(`step${index + 1}`);
        if (stepData) {
          completed.push(index);
        }
      });
      setCompletedSteps(completed);
    };
    loadCompletedSteps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const handleStepClick = (index: number) => {
    // Check if we have survey_id (payment done)
    const survey_id = localStorage.getItem("survey_id");
    if (!survey_id) {
      if (isProtectedRoute) {
        router.push(`/${locale}/analysis/launch-analysis/payment`);
      } else {
        router.push(`/${locale}/launch-analysis/payment`);
      }
      return;
    }

    // Can only navigate to completed steps or the next step
    if (completedSteps.includes(index) || index === completedSteps.length) {
      router.push(steps[index].path);
    }
  };

  return (
    <div className="mb-8">
      <div className="w-full flex justify-between items-center">
        {steps.map((step, index) => {
          const isActive = index === currentStepIndex;
          const isPast = completedSteps.includes(index);
          const isClickable = isPast || index === completedSteps.length;

          return (
            <div
              key={step.path}
              className={`flex flex-col items-center ${index !== steps.length - 1 ? "w-full" : ""
                }`}
              onClick={() => isClickable && handleStepClick(index)}
              style={{ cursor: isClickable ? "pointer" : "default" }}
            >
              <div className="flex items-center w-full">
                <div
                  className={`flex items-center justify-center rounded-full w-8 h-8 text-sm font-medium shrink-0
                    ${isActive ? "bg-primary text-primary-foreground" : ""}
                    ${isPast ? "text-primary border-2 border-primary" : ""}
                    ${!isActive && !isPast ? "bg-muted text-muted-foreground border-2 border-primary/20" : ""}
                    ${isClickable ? "hover:ring-2 hover:ring-primary/50" : ""}
                  `}
                >
                  {index + 1}
                </div>
                {index !== steps.length - 1 && (
                  <div
                    className={`h-[2px] w-full mx-2
                      ${isPast ? "bg-primary" : "bg-primary/20"}
                    `}
                  />
                )}
              </div>
              <span
                className={`text-xs mt-1.5 text-center
                ${isActive ? "text-primary font-medium" : "text-muted-foreground"}
                ${isPast ? "text-primary/80" : ""}
                ${isClickable ? "hover:text-primary" : ""}
                hidden sm:block
              `}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
