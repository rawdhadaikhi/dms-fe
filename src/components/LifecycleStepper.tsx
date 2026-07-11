import { Box, HStack, Icon, Text, Tooltip, VStack } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import {
  FiUpload, FiEye, FiZap, FiEdit3, FiCheckCircle,
  FiClock, FiXCircle, FiArchive, FiCheck,
} from "react-icons/fi";
import type { LifecycleStatus } from "../types/notifications";
import { computeEffectiveStatus, isExpiringSoon } from "../utils/lifecycleUtils";

// ── Types ─────────────────────────────────────────────────────────────────────

type StepState = "completed" | "current" | "future" | "disabled";

export type AiStatus = "uploaded" | "analyzed" | "to_verify";

interface StepDef {
  key:  string; // also the i18n lookup key: workflows.stepper.steps.<key>.label / .desc
  icon: React.ElementType;
  cs:   string;
}

// ── Two fixed pipelines ───────────────────────────────────────────────────────
// Labels and descriptions live in i18n (workflows.stepper.steps.<key>) — resolved at render time.

const LOW_STEPS: StepDef[] = [
  { key: "uploaded",  icon: FiUpload,      cs: "cyan"   },
  { key: "to_verify", icon: FiEye,         cs: "yellow" },
  { key: "draft",     icon: FiEdit3,       cs: "orange" },
  { key: "active",    icon: FiCheckCircle, cs: "green"  },
  { key: "expiring",  icon: FiClock,       cs: "yellow" },
  { key: "expired",   icon: FiXCircle,     cs: "red"    },
  { key: "archived",  icon: FiArchive,     cs: "blue"   },
];

const HIGH_STEPS: StepDef[] = [
  { key: "uploaded", icon: FiUpload,      cs: "cyan"   },
  { key: "analysed", icon: FiZap,         cs: "purple" },
  { key: "active",   icon: FiCheckCircle, cs: "green"  },
  { key: "expiring", icon: FiClock,       cs: "yellow" },
  { key: "expired",  icon: FiXCircle,     cs: "red"    },
  { key: "archived", icon: FiArchive,     cs: "blue"   },
];

const DARK_ICON_ON_SOLID = new Set(["yellow"]);

// ── Current step index ────────────────────────────────────────────────────────

function getCurrentIndex(
  aiStatus: AiStatus,
  lifecycleStatus: LifecycleStatus,  // already effective (deadline-corrected)
  isHigh: boolean,
  expiringSoon: boolean,
): number {
  if (isHigh) {
    // HIGH: Uploaded(0) → Analysed(1) → Active(2) → Expiring(3) → Expired(4) → Archived(5)
    switch (lifecycleStatus) {
      case "active":   return expiringSoon ? 3 : 2;
      case "expired":  return 4;
      case "archived": return 5;
      default:
        // FIX 3: when AI has analysed the doc but lifecycle is still draft/unknown,
        // advance past Analysed to Active — "analysed" means ready to be active.
        // The Analysed step is a *transit* step, not a resting state.
        return aiStatus === "analyzed" ? 2 : 0;
    }
  } else {
    // LOW: Uploaded(0) → To Verify(1) → Draft(2) → Active(3) → Expiring(4) → Expired(5) → Archived(6)
    switch (lifecycleStatus) {
      case "active":   return expiringSoon ? 4 : 3;
      case "expired":  return 5;
      case "archived": return 6;
      case "draft":    return 2;
      default:         return aiStatus === "to_verify" ? 1 : 0;
    }
  }
}

// ── Styles ────────────────────────────────────────────────────────────────────

interface SS {
  circleBg: string; circleBgDk: string;
  circleBdr: string; circleBdrDk: string;
  shadow?: string;
  iconClr: string; iconClrDk: string;
  lblClr: string; lblClrDk: string;
  lineClr: string; lineClrDk: string;
}

function getStyles(state: StepState, cs: string): SS {
  const iconOnSolid = DARK_ICON_ON_SOLID.has(cs) ? `${cs}.800` : "white";
  switch (state) {
    case "completed":
      return {
        circleBg:  `${cs}.50`,  circleBgDk:  `${cs}.900`,
        circleBdr: `${cs}.200`, circleBdrDk: `${cs}.700`,
        iconClr:   `${cs}.400`, iconClrDk:   `${cs}.300`,
        lblClr:    `${cs}.500`, lblClrDk:    `${cs}.400`,
        lineClr:   `${cs}.200`, lineClrDk:   `${cs}.700`,
      };
    case "current":
      return {
        circleBg:  `${cs}.500`, circleBgDk:  `${cs}.400`,
        circleBdr: `${cs}.500`, circleBdrDk: `${cs}.400`,
        shadow:    `0 0 0 4px var(--chakra-colors-${cs}-100)`,
        iconClr:   iconOnSolid, iconClrDk:   iconOnSolid,
        lblClr:    `${cs}.600`, lblClrDk:    `${cs}.200`,
        lineClr:   "gray.200",  lineClrDk:   "gray.600",
      };
    case "disabled":
    case "future":
    default:
      return {
        circleBg:  "gray.50",  circleBgDk:  "gray.800",
        circleBdr: "gray.200", circleBdrDk: "gray.600",
        iconClr:   "gray.300", iconClrDk:   "gray.600",
        lblClr:    "gray.400", lblClrDk:    "gray.500",
        lineClr:   "gray.200", lineClrDk:   "gray.700",
      };
  }
}

// ── Component ─────────────────────────────────────────────────────────────────

export interface LifecycleStepperProps {
  aiStatus?:         AiStatus;
  status:            LifecycleStatus; // raw DB status — we compute effective internally
  isHighConfidence?: boolean;
  deadline?:         string | null;
  disabled?:         boolean;
}

export function LifecycleStepper({
  aiStatus         = "uploaded",
  status,
  isHighConfidence = false,
  deadline,
  disabled         = false,
}: LifecycleStepperProps) {
  const { t } = useTranslation();

  // FIX 2+3: compute effective status once here so the stepper is always in sync
  const effectiveStatus: LifecycleStatus = disabled
    ? status
    : computeEffectiveStatus(status, deadline);

  const expiringSoon = !disabled && isExpiringSoon(status, deadline);

  const steps        = isHighConfidence ? HIGH_STEPS : LOW_STEPS;
  const currentIndex = disabled
    ? -1
    : getCurrentIndex(aiStatus, effectiveStatus, isHighConfidence, expiringSoon);

  const getState = (index: number): StepState => {
    if (disabled)               return "disabled";
    if (index < currentIndex)   return "completed";
    if (index === currentIndex) return "current";
    return "future";
  };

  return (
    <Box
      w="full" overflowX="auto" pb={2}
      sx={{
        "&::-webkit-scrollbar": { display: "none" },
        "scrollbarWidth": "none",
        "msOverflowStyle": "none",
      }}
    >
      <HStack spacing={0} align="flex-start" minW="560px">
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;
          const state  = getState(index);
          const ss     = getStyles(state, step.cs);
          const label  = t(`workflows.stepper.steps.${step.key}.label`);
          const desc   = t(`workflows.stepper.steps.${step.key}.desc`);

          return (
            <HStack key={step.key} spacing={0} flex={isLast ? undefined : 1} align="flex-start">

              {/* Step node */}
              <VStack spacing="5px" align="center" minW="76px" maxW="76px">
                <Tooltip label={desc} fontSize="xs" hasArrow placement="top">
                  <Box
                    w="38px" h="38px" borderRadius="full"
                    bg={ss.circleBg} border="2px solid" borderColor={ss.circleBdr}
                    boxShadow={ss.shadow}
                    display="flex" alignItems="center" justifyContent="center"
                    flexShrink={0}
                    opacity={disabled ? 0.25 : 1}
                    transition="all 0.2s"
                    _dark={{ bg: ss.circleBgDk, borderColor: ss.circleBdrDk }}
                  >
                    {state === "completed" && (
                      <Icon as={FiCheck} boxSize="14px" color={ss.iconClr} _dark={{ color: ss.iconClrDk }} />
                    )}
                    {state === "current" && (
                      <Icon as={step.icon} boxSize="16px" color={ss.iconClr} _dark={{ color: ss.iconClrDk }} />
                    )}
                    {(state === "future" || state === "disabled") && (
                      <Icon as={step.icon} boxSize="14px" color={ss.iconClr} _dark={{ color: ss.iconClrDk }} />
                    )}
                  </Box>
                </Tooltip>

                <Text
                  fontSize="12px"
                  fontWeight={state === "current" ? "700" : state === "completed" ? "500" : "400"}
                  color={ss.lblClr}
                  opacity={disabled ? 0.3 : 1}
                  textAlign="center" lineHeight="1.3" noOfLines={1}
                  _dark={{ color: ss.lblClrDk }}
                >
                  {label}
                </Text>

                <Text
                  fontSize="10px" textAlign="center" lineHeight="1.3" noOfLines={2}
                  color={state === "current" ? ss.lblClr : "gray.400"}
                  opacity={
                    disabled              ? 0.2
                    : state === "current" ? 0.85
                    : state === "future"  ? 0.55
                    : 0.75
                  }
                  _dark={{ color: state === "current" ? ss.lblClrDk : "gray.500" }}
                >
                  {desc}
                </Text>
              </VStack>

              {/* Connector */}
              {!isLast && (
                <Box
                  flex={1} h="2px" borderRadius="full" bg={ss.lineClr}
                  mt="18px" mx="3px"
                  opacity={disabled ? 0.1 : state === "future" ? 0.3 : 1}
                  transition="background 0.2s"
                  _dark={{ bg: ss.lineClrDk }}
                />
              )}
            </HStack>
          );
        })}
      </HStack>
    </Box>
  );
}