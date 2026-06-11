// pages/DocumentDetailPage.tsx
import { useEffect, useState } from "react";
import {
  Box,
  Container,
  VStack,
  HStack,
  Text,
  Button,
  Skeleton,
  SkeletonText,
  useColorModeValue,
  useToast,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  Heading,
  Spinner,
  Flex,
} from "@chakra-ui/react";
import { ArrowBackIcon, ChevronRightIcon, TimeIcon } from "@chakra-ui/icons";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { SummarySection }   from "../components/SummarySection";
import { documentsService } from "../services/documents.services";
import { extractErrorMessage } from "../services/api.services";
import type { DocumentDetail } from "../types/api";
import { DocumentInfoPanel } from "../components/DocumentHeader";
import { KeyPointsSection } from "../components/KeyPointsSection";
import { AskAISection }     from "../components/AskAiSection";

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast    = useToast();
  const { t }    = useTranslation();

  const bg      = useColorModeValue("gray.50",  "gray.900");
  const cardBg  = useColorModeValue("white",    "gray.800");
  const muted   = useColorModeValue("gray.500", "gray.400");
  const border  = useColorModeValue("gray.200", "gray.700");

  const [detail,         setDetail]         = useState<DocumentDetail | null>(null);
  const [summary,        setSummary]        = useState("");
  const [insights,       setInsights]       = useState<unknown>([]);
  const [loading,        setLoading]        = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    void fetchDocument(id);
  }, [id]);

  const fetchDocument = async (docId: string) => {
    setLoading(true);

    try {
      const d = await documentsService.get(docId);
      setDetail(d);

      setSummaryLoading(true);

      try {
        const summaryResponse = await documentsService.getSummary(docId);
        setSummary(summaryResponse.summary || "");

        const raw = (summaryResponse as any).insights;
        setInsights(Array.isArray(raw) ? raw : []);
      } catch {
        setSummary("");
      } finally {
        setSummaryLoading(false);
      }

      try {
        const insightsResponse = await documentsService.getInsights(docId);
        setInsights(insightsResponse);
      } catch {
        setInsights(null);
      }
    } catch (err) {
      toast({
        title: extractErrorMessage(err, t("errors.serverError", "Server error")),
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const canShowAiSections =
    detail?.status === "analyzed" || !!detail?.aiResult;

  if (loading) return <DocumentDetailSkeleton />;

  if (!detail) {
    return <DocumentNotFound onBack={() => navigate("/documents")} />;
  }

  return (
    <Box minH="100vh" bg={bg}>
      <Container
        maxW="100%"
        px={{ base: 3, sm: 4, md: 6 }}
        py={{ base: 4, md: 6 }}
      >
        {/* ── Top bar: breadcrumb + View History button ────────────────── */}
        <Flex
          align={{ base: "flex-start", sm: "center" }}
          justify="space-between"
          direction={{ base: "column", sm: "row" }}
          gap={{ base: 3, sm: 0 }}
          mb={{ base: 4, md: 6 }}
        >
          <Breadcrumb
            spacing={1.5}
            separator={<ChevronRightIcon color="gray.400" />}
            fontSize={{ base: "xs", md: "sm" }}
          >
            <BreadcrumbItem>
              <BreadcrumbLink
                onClick={() => navigate("/documents")}
                color="gray.500"
                _hover={{ color: "blue.500" }}
              >
                {t("nav.documents", "Documents")}
              </BreadcrumbLink>
            </BreadcrumbItem>

            <BreadcrumbItem isCurrentPage>
              <Text
                color="gray.700"
                fontWeight="medium"
                noOfLines={1}
                maxW={{ base: "180px", sm: "280px", md: "420px" }}
                fontSize={{ base: "xs", md: "sm" }}
              >
                {detail.docName}
              </Text>
            </BreadcrumbItem>
          </Breadcrumb>

          {/* View History button — navigates to the version history page */}
          <Button
            leftIcon={<TimeIcon />}
            size={{ base: "xs", md: "sm" }}
            variant="outline"
            flexShrink={0}
            onClick={() => navigate(`/documents/${id}/history`)}
          >
            {t("versionHistory.viewHistory", "View History")}
          </Button>
        </Flex>

        <VStack spacing={{ base: 4, md: 6 }} align="stretch">

          {/* Document Info */}
          <DocumentInfoPanel
            detail={detail}
            onDetailUpdated={setDetail}
            onDeleted={() => navigate("/documents")}
          />

          {/* Summary */}
          <Box
            bg={cardBg}
            borderRadius="xl"
            shadow="sm"
            border="1px solid"
            borderColor={border}
            p={{ base: 4, sm: 5, md: 6 }}
          >
            <Heading size={{ base: "xs", md: "sm" }} mb={4}>
              {t("summarysection.summaryTitle", "Summary")}
            </Heading>

            {summaryLoading ? (
              <HStack justify="center" py={{ base: 5, md: 8 }}>
                <Spinner aria-label={t("common.loading", "Loading...")} />
                <Text fontSize={{ base: "sm", md: "md" }}>
                  {t("common.loading", "Loading...")}
                </Text>
              </HStack>
            ) : canShowAiSections ? (
              <SummarySection
                documentId={detail.id}
                existingSummary={summary}
                onSummaryUpdate={(nextSummary) => {
                  setSummary(nextSummary);
                  setDetail((prev) =>
                    prev
                      ? {
                          ...prev,
                          aiResult: prev.aiResult
                            ? { ...prev.aiResult, summary: nextSummary }
                            : prev.aiResult,
                        }
                      : prev
                  );
                }}
              />
            ) : (
              <Text color={muted} fontSize={{ base: "sm", md: "md" }}>
                {t("documents.noAiResult", "AI analysis not available for this document.")}
              </Text>
            )}
          </Box>

          {/* Key Points */}
          <Box
            bg={cardBg}
            borderRadius="xl"
            shadow="sm"
            border="1px solid"
            borderColor={border}
            p={{ base: 4, sm: 5, md: 6 }}
          >
            <KeyPointsSection
              documentId={detail.id}
              existingKeyPoints={insights}
              onKeyPointsUpdate={(nextInsights) => {
                setInsights(nextInsights);
                setDetail((prev) => {
                  if (!prev) return prev;
                  const nextAiResult = prev.aiResult
                    ? { ...prev.aiResult, insights: nextInsights }
                    : prev.aiResult;
                  return { ...prev, aiResult: nextAiResult };
                });
              }}
            />
          </Box>

          {/* Ask AI */}
          <Box
            bg={cardBg}
            borderRadius="xl"
            shadow="sm"
            border="1px solid"
            borderColor={border}
            p={{ base: 4, sm: 5, md: 6 }}
          >
            <AskAISection
              documentId={detail.id}
              documentName={detail.docName}
            />
          </Box>
        </VStack>
      </Container>
    </Box>
  );
}

/* ─── Skeleton ──────────────────────────────────────────────────────── */

function DocumentDetailSkeleton() {
  const bg     = useColorModeValue("gray.50",  "gray.900");
  const cardBg = useColorModeValue("white",    "gray.800");

  return (
    <Box minH="100vh" bg={bg}>
      <Container
        maxW="100%"
        px={{ base: 3, sm: 4, md: 6 }}
        py={{ base: 4, md: 6 }}
      >
        <Skeleton height="20px" width={{ base: "160px", md: "220px" }} mb={{ base: 4, md: 6 }} borderRadius="md" />

        <VStack spacing={{ base: 4, md: 6 }} align="stretch">
          <Box bg={cardBg} borderRadius="xl" shadow="sm" p={{ base: 4, md: 6 }}>
            <Skeleton height="28px" width={{ base: "200px", md: "320px" }} mb={4} />
            <HStack spacing={2} mb={6} wrap="wrap">
              <Skeleton height="24px" width="70px" borderRadius="full" />
              <Skeleton height="24px" width="90px" borderRadius="full" />
              <Skeleton height="24px" width="80px" borderRadius="full" />
            </HStack>
            <SkeletonText noOfLines={2} spacing={3} />
          </Box>

          {[1, 2, 3].map((i) => (
            <Box key={i} bg={cardBg} borderRadius="xl" shadow="sm" p={{ base: 4, md: 6 }}>
              <Skeleton height="24px" width={{ base: "140px", md: "180px" }} mb={4} />
              <SkeletonText noOfLines={4} spacing={3} />
            </Box>
          ))}
        </VStack>
      </Container>
    </Box>
  );
}

/* ─── Not Found ─────────────────────────────────────────────────────── */

function DocumentNotFound({ onBack }: Readonly<{ onBack: () => void }>) {
  const { t } = useTranslation();

  return (
    <Flex
      minH="100vh"
      align="center"
      justify="center"
      direction="column"
      gap={4}
      px={4}
    >
      <Text
        fontSize={{ base: "lg", md: "xl" }}
        fontWeight="semibold"
        color="gray.600"
        textAlign="center"
      >
        {t("errors.notFound", "Document not found.")}
      </Text>

      <Button leftIcon={<ArrowBackIcon />} onClick={onBack} variant="outline">
        {t("common.back", "Back to document")}
      </Button>
    </Flex>
  );
}