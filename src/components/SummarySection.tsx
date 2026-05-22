// components/document-detail/SummarySection.tsx
import {
  Box,
  Flex,
  VStack,
  HStack,
  Text,
  Button,
  Icon,
  Spinner,
  IconButton,
  useColorModeValue,
  useToast,
  Tooltip,
  Divider,
} from "@chakra-ui/react";
import { CopyIcon, DownloadIcon, RepeatIcon } from "@chakra-ui/icons";
import { FiFileText, FiZap } from "react-icons/fi";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { documentsService } from "../services/documents.services";

interface SummarySectionProps {
  documentId: string;
  existingSummary?: string;
  onSummaryUpdate: (summary: string) => void;
}

type SectionState = "idle" | "loading" | "done" | "error";

export function SummarySection({
  documentId,
  existingSummary,
  onSummaryUpdate,
}: Readonly<SummarySectionProps>) {
  const toast = useToast();
  const { t, i18n } = useTranslation();

  const [summary, setSummary] = useState<string>(existingSummary ?? "");
  const [state, setState] = useState<SectionState>(
    existingSummary ? "done" : "idle"
  );
  const [errorMsg, setErrorMsg] = useState("");

  const sectionBorder = useColorModeValue("gray.200", "gray.600");
  const labelColor    = useColorModeValue("gray.600", "gray.300");
  const summaryBg     = useColorModeValue("gray.50",  "gray.750");
  const summaryText   = useColorModeValue("gray.800", "gray.100");
  const iconBg        = useColorModeValue("blue.50",  "rgba(59,130,246,0.12)");

  const isRTL = i18n.language === "ar";

  const handleGenerate = async () => {
    setState("loading");
    setErrorMsg("");

    try {
      const result = (await documentsService.summarizeDocument(documentId)) as any;

      setSummary(result.summary);
      if (onSummaryUpdate) onSummaryUpdate(result.summary);
      setState("done");

      toast({
        title: t("summarysection.toastGenerated"),
        status: "success",
        duration: 2000,
      });
    } catch (err: any) {
      setState("error");
      setErrorMsg(err?.message ?? t("summarysection.toastFailed"));

      toast({
        title: t("summarysection.toastFailed"),
        status: "error",
        duration: 3000,
      });
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(summary);
    toast({
      title: t("summarysection.toastCopied"),
      status: "success",
      duration: 1500,
    });
  };

  const handleDownload = () => {
    const blob = new Blob([summary], { type: "text/plain" });
    const url  = URL.createObjectURL(blob);
    const downloadLink    = window.document.createElement("a");
    downloadLink.href     = url;
    downloadLink.download = `summary-${documentId}.txt`;
    downloadLink.click();
    URL.revokeObjectURL(url);
  };

  return (
    <VStack spacing={0} align="stretch" dir={isRTL ? "rtl" : "ltr"}>

      {/* ── Section Header ── */}
      <Flex
        justify="space-between"
        align={{ base: "flex-start", sm: "center" }}
        direction={{ base: "column", sm: "row" }}
        gap={{ base: 3, sm: 0 }}
        mb={4}
      >
        <HStack spacing={3}>
          <Flex
            w="36px"
            h="36px"
            borderRadius="10px"
            bg={iconBg}
            align="center"
            justify="center"
            flexShrink={0}
          >
            <Icon as={FiFileText} color="blue.500" boxSize={4} />
          </Flex>

          <VStack spacing={0} align="flex-start">
            <Text
              fontWeight="700"
              fontSize={{ base: "sm", md: "md" }}
              color={useColorModeValue("gray.900", "white")}
            >
              {t("summarysection.title")}
            </Text>
            <Text fontSize="xs" color={labelColor}>
              {state === "done"
                ? t("summarysection.subtitleDone")
                : t("summarysection.subtitleIdle")}
            </Text>
          </VStack>
        </HStack>

        {/* Action buttons */}
        <HStack spacing={2} flexShrink={0}>
          {state === "done" && (
            <>
              <Tooltip label={t("summarysection.tooltipCopy")}>
                <IconButton
                  icon={<CopyIcon />}
                  aria-label="Copy"
                  size="sm"
                  variant="ghost"
                  colorScheme="gray"
                  borderRadius="lg"
                  onClick={handleCopy}
                />
              </Tooltip>

              <Tooltip label={t("summarysection.tooltipDownload")}>
                <IconButton
                  icon={<DownloadIcon />}
                  aria-label="Download"
                  size="sm"
                  variant="ghost"
                  colorScheme="gray"
                  borderRadius="lg"
                  onClick={handleDownload}
                />
              </Tooltip>

              <Button
                leftIcon={<RepeatIcon />}
                size="sm"
                variant="outline"
                colorScheme="blue"
                borderRadius="lg"
                onClick={handleGenerate}
              >
                {/* Full label on md+, icon-only on mobile */}
                <Box display={{ base: "none", md: "inline" }}>
                  {t("summarysection.btnResummarize")}
                </Box>
                <Box display={{ base: "inline", md: "none" }}>
                  {t("summarysection.btnResummarize").split(" ")[0]}
                </Box>
              </Button>
            </>
          )}

          {state === "idle" && (
            <Button
              leftIcon={<Icon as={FiZap} />}
              size="sm"
              colorScheme="blue"
              borderRadius="lg"
              onClick={handleGenerate}
            >
              {t("summarysection.btnGenerate")}
            </Button>
          )}

          {state === "error" && (
            <Button
              size="sm"
              colorScheme="red"
              variant="outline"
              borderRadius="lg"
              onClick={handleGenerate}
              leftIcon={<RepeatIcon />}
            >
              {t("summarysection.btnRetry")}
            </Button>
          )}
        </HStack>
      </Flex>

      <Divider mb={4} borderColor={sectionBorder} />

      {/* ── Content Area ── */}
      {state === "idle" && (
        <EmptyState
          icon={FiFileText}
          title={t("summarysection.emptyTitle")}
          description={t("summarysection.emptyDescription")}
        />
      )}

      {state === "loading" && <SummaryLoadingSkeleton />}

      {state === "error" && (
        <Box
          bg="red.50"
          border="1px solid"
          borderColor="red.200"
          borderRadius="lg"
          p={{ base: 3, md: 4 }}
        >
          <Text color="red.600" fontSize="sm">
            {errorMsg || t("summarysection.errorDefault")}
          </Text>
        </Box>
      )}

      {state === "done" && summary && (
        <Box
          bg={summaryBg}
          border="1px solid"
          borderColor={sectionBorder}
          borderRadius="xl"
          p={{ base: 4, md: 5 }}
          position="relative"
        >
          {/* Accent bar — left in LTR, right in RTL */}
          <Box
            position="absolute"
            left={isRTL ? "auto" : 0}
            right={isRTL ? 0 : "auto"}
            top={4}
            bottom={4}
            w="3px"
            bg="blue.400"
            borderRadius="full"
          />

          <Text
            fontSize={{ base: "xs", md: "sm" }}
            lineHeight="1.85"
            color={summaryText}
            pl={isRTL ? 0 : 3}
            pr={isRTL ? 3 : 0}
            whiteSpace="pre-wrap"
          >
            {summary}
          </Text>
        </Box>
      )}
    </VStack>
  );
}

// ─── Loading Skeleton ──────────────────────────────────────────────────────────

function SummaryLoadingSkeleton() {
  const { t } = useTranslation();
  const bg    = useColorModeValue("gray.100", "gray.700");

  return (
    <Box
      bg={useColorModeValue("gray.50", "gray.750")}
      border="1px solid"
      borderColor={useColorModeValue("gray.200", "gray.600")}
      borderRadius="xl"
      p={{ base: 4, md: 5 }}
    >
      <HStack spacing={3} mb={4}>
        <Spinner size="sm" color="blue.500" />
        <Text fontSize="sm" color="blue.500" fontWeight="500">
          {t("summarysection.loadingText")}
        </Text>
      </HStack>

      <VStack spacing={2} align="stretch">
        {[90, 75, 88, 60, 72].map((w, i) => (
          <Box
            key={i}
            h="14px"
            borderRadius="full"
            bg={bg}
            w={`${w}%`}
            sx={{
              "@keyframes shimmer": {
                "0%,100%": { opacity: 0.5 },
                "50%":     { opacity: 1 },
              },
              animation: `shimmer 1.4s ease-in-out ${i * 0.15}s infinite`,
            }}
          />
        ))}
      </VStack>
    </Box>
  );
}

// ─── Empty State ───────────────────────────────────────────────────────────────

function EmptyState({
  icon,
  title,
  description,
}: Readonly<{
  icon: React.ElementType;
  title: string;
  description: string;
}>) {
  const color = useColorModeValue("gray.400", "gray.500");

  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
      py={{ base: 6, md: 10 }}
      gap={2}
      border="1px dashed"
      borderColor={useColorModeValue("gray.200", "gray.600")}
      borderRadius="xl"
      px={4}
    >
      <Icon as={icon} boxSize={{ base: 6, md: 8 }} color={color} />
      <Text fontWeight="600" color={color} fontSize="sm" textAlign="center">
        {title}
      </Text>
      <Text
        color={color}
        fontSize="xs"
        maxW={{ base: "240px", md: "320px" }}
        textAlign="center"
      >
        {description}
      </Text>
    </Flex>
  );
}