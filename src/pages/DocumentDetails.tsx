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
import { ArrowBackIcon, ChevronRightIcon } from "@chakra-ui/icons";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { SummarySection } from "../components/SummarySection";
import { documentsService } from "../services/documents.services";
import { extractErrorMessage } from "../services/api.services";
import type { DocumentDetail } from "../types/api";
import { DocumentInfoPanel } from "../components/DocumentHeader";
import { KeyPointsSection } from "../components/KeyPointsSection";
import { AskAISection } from "../components/AskAiSection";

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useTranslation();

  const bg = useColorModeValue("gray.50", "gray.900");
  const cardBg = useColorModeValue("white", "gray.800");
  const muted = useColorModeValue("gray.500", "gray.400");
  const border = useColorModeValue("gray.200", "gray.700");


  const [detail, setDetail] = useState<DocumentDetail | null>(null);
  const [summary, setSummary] = useState("");
  const [insights, setInsights] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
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
    } catch (err) {
      toast({
        title: extractErrorMessage(err, t("errors.serverError")),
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
      <Container maxW="100%" px={{ base: 4, md: 6 }} py={6}>
        {/* Breadcrumb */}
        <Breadcrumb
          spacing={2}
          separator={<ChevronRightIcon color="gray.400" />}
          mb={6}
          fontSize="sm"
        >
          <BreadcrumbItem>
            <BreadcrumbLink
              onClick={() => navigate("/documents")}
              color="gray.500"
              _hover={{ color: "blue.500" }}
            >
              {t("nav.documents")}
            </BreadcrumbLink>
          </BreadcrumbItem>

          <BreadcrumbItem isCurrentPage>
            <Text color="gray.700" fontWeight="medium" noOfLines={1} maxW="320px">
              {detail.docName}
            </Text>
          </BreadcrumbItem>
        </Breadcrumb>

        <VStack spacing={6} align="stretch">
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
            p={6}
          >
            <Heading size="sm" mb={4}>
              {t("summarysection.summaryTitle")}
            </Heading>

            {summaryLoading ? (
              <HStack justify="center" py={8}>
                <Spinner />
                <Text>{t("common.loading")}</Text>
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
              <Text color={muted}>
                {t("documents.noAiResult")}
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
            p={6}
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

                  return {
                    ...prev,
                    aiResult: nextAiResult,
                  };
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
            p={6}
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

/* ===================== Skeleton ===================== */

function DocumentDetailSkeleton() {
  const bg = useColorModeValue("gray.50", "gray.900");
  const cardBg = useColorModeValue("white", "gray.800");

  return (
    <Box minH="100vh" bg={bg}>
      <Container maxW="100%" px={{ base: 4, md: 6 }} py={6}>
        <Skeleton height="20px" width="220px" mb={6} borderRadius="md" />

        <VStack spacing={6} align="stretch">
          <Box bg={cardBg} borderRadius="xl" shadow="sm" p={6}>
            <Skeleton height="28px" width="320px" mb={4} />
            <HStack spacing={2} mb={6}>
              <Skeleton height="24px" width="70px" borderRadius="full" />
              <Skeleton height="24px" width="90px" borderRadius="full" />
              <Skeleton height="24px" width="80px" borderRadius="full" />
            </HStack>
            <SkeletonText noOfLines={2} spacing={3} />
          </Box>

          {[1, 2, 3].map((i) => (
            <Box key={i} bg={cardBg} borderRadius="xl" shadow="sm" p={6}>
              <Skeleton height="24px" width="180px" mb={4} />
              <SkeletonText noOfLines={4} spacing={3} />
            </Box>
          ))}
        </VStack>
      </Container>
    </Box>
  );
}

/* ===================== Not Found ===================== */

function DocumentNotFound({ onBack }: Readonly<{ onBack: () => void }>) {
  const { t } = useTranslation();

  return (
    <Flex minH="100vh" align="center" justify="center" direction="column" gap={4}>
      <Text fontSize="xl" fontWeight="semibold" color="gray.600">
        {t("errors.notFound")}
      </Text>

      <Button leftIcon={<ArrowBackIcon />} onClick={onBack} variant="outline">
        {t("common.cancel")}
      </Button>
    </Flex>
  );
}