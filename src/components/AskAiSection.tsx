// components/document-detail/AskAISection.tsx
import {
  Box,
  Flex,
  VStack,
  HStack,
  Text,
  Icon,
  Input,
  IconButton,
  Button,
  Spinner,
  useColorModeValue,
  useToast,
  Divider,
  Kbd,
} from "@chakra-ui/react";
import { ArrowForwardIcon } from "@chakra-ui/icons";
import { FiMessageSquare, FiUser, FiZap } from "react-icons/fi";
import { useState, useRef, useEffect } from "react";
import { documentsService } from "../services/documents.services";
import { useTranslation } from "react-i18next";

interface AskAISectionProps {
  documentId: string;
  documentName: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const SUGGESTED_QUESTIONS = [
  "What is the main purpose of this document?",
  "Are there any deadlines or important dates?",
  "Who are the key parties mentioned?",
  "What are the main obligations or commitments?",
];

export function AskAISection(
  { documentId, documentName }: Readonly<AskAISectionProps>
) {
  const toast = useToast();
  const bottomRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const sectionBorder = useColorModeValue("gray.200", "gray.600");
  const labelColor = useColorModeValue("gray.600", "gray.300");
  const iconBg = useColorModeValue("green.50", "rgba(16,185,129,0.12)");
  const inputBg = useColorModeValue("white", "gray.700");
  const userMsgBg = useColorModeValue("blue.500", "blue.500");
  const aiMsgBg = useColorModeValue("gray.100", "gray.700");
  const aiMsgText = useColorModeValue("gray.800", "gray.100");
  const suggBg = useColorModeValue("gray.50", "gray.750");
  const suggHover = useColorModeValue("blue.50", "rgba(59,130,246,0.1)");
  const iconColor = useColorModeValue("gray.300", "gray.600");
  const btnColor = useColorModeValue("gray.700", "gray.200");

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (question?: string) => {
    const text = (question ?? input).trim();
    if (!text || isLoading) return;

    const userMsg: Message = {
      role: "user",
      content: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const result = await documentsService.ask(documentId, text);

      const aiMsg: Message = {
        role: "assistant",
        content: result.answer,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      toast({
        title: t("askAI.sendError"),
        status: "error",
        duration: 3000,
      });

      setMessages((prev) => prev.filter((m) => m !== userMsg));
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <VStack spacing={0} align="stretch">
      {/* ── Section Header ── */}
      <Flex justify="space-between" align="center" mb={4}>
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
            <Icon as={FiMessageSquare} color="green.500" boxSize={4} />
          </Flex>

          <VStack spacing={0} align="flex-start">
            <Text fontWeight="700" fontSize="md" color={useColorModeValue("gray.900", "white")}>
              {t("askAI.title")}
            </Text>

            <Text fontSize="xs" color={labelColor}>
              {t("askAI.subtitle", { name: documentName })}
            </Text>
          </VStack>
        </HStack>

        {messages.length > 0 && (
          <Button
            size="xs"
            variant="ghost"
            colorScheme="gray"
            onClick={() => setMessages([])}
          >
            {t("askAI.clear")}
          </Button>
        )}
      </Flex>

      <Divider mb={4} borderColor={sectionBorder} />

      {/* ── Conversation ── */}
      {messages.length === 0 ? (
        /* Empty state with suggested questions */
        <VStack spacing={3} mb={4}>
          <Flex direction="column" align="center" gap={1} py={4}>
            <Icon
              as={FiMessageSquare}
              boxSize={7}
              color={iconColor}
            />
            <Text fontSize="sm" fontWeight="500" color={labelColor}>
              {t("askAI.emptyTitle")}
            </Text>
          </Flex>

          {/* Suggested questions */}
          <Box w="full">
            <Text
              fontSize="11px"
              fontWeight="600"
              color={labelColor}
              textTransform="uppercase"
              letterSpacing="wider"
              mb={2}
            >
              {t("askAI.suggestedTitle")}
            </Text>

            <VStack spacing={1.5} align="stretch">
              {SUGGESTED_QUESTIONS.map((q) => (
                <Button
                  key={q}
                  size="sm"
                  variant="ghost"
                  justifyContent="flex-start"
                  bg={suggBg}
                  _hover={{ bg: suggHover }}
                  borderRadius="lg"
                  h="auto"
                  py={2.5}
                  px={3}
                  fontWeight="400"
                  fontSize="sm"
                  color={btnColor}
                  whiteSpace="normal"
                  textAlign="left"
                  border="1px solid"
                  borderColor={sectionBorder}
                  leftIcon={<Icon as={FiZap} color="green.400" boxSize={3.5} flexShrink={0} />}
                  onClick={() => handleSend(q)}
                >
                  {q}
                </Button>
              ))}
            </VStack>
          </Box>
        </VStack>
      ) : (
        /* Messages */
        <Box
          maxH="360px"
          overflowY="auto"
          mb={4}
          css={{
            "&::-webkit-scrollbar": { width: "4px" },
            "&::-webkit-scrollbar-thumb": {
              background: "#CBD5E0",
              borderRadius: "4px",
            },
          }}
        >
          <VStack spacing={3} align="stretch" px={1}>
            {messages.map((msg, i) => (
              <Flex
                key={i}
                justify={msg.role === "user" ? "flex-end" : "flex-start"}
                align="flex-end"
                gap={2}
              >
                {msg.role === "assistant" && (
                  <Flex
                    w="24px"
                    h="24px"
                    borderRadius="full"
                    bg="green.500"
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon as={FiZap} color="white" boxSize={3} />
                  </Flex>
                )}

                <Box
                  maxW="80%"
                  bg={msg.role === "user" ? userMsgBg : aiMsgBg}
                  color={msg.role === "user" ? "white" : aiMsgText}
                  borderRadius={
                    msg.role === "user"
                      ? "18px 18px 4px 18px"
                      : "18px 18px 18px 4px"
                  }
                  px={4}
                  py={2.5}
                  fontSize="sm"
                  lineHeight="1.6"
                >
                  {msg.content}
                </Box>

                {msg.role === "user" && (
                  <Flex
                    w="24px"
                    h="24px"
                    borderRadius="full"
                    bg="blue.100"
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon as={FiUser} color="blue.600" boxSize={3} />
                  </Flex>
                )}
              </Flex>
            ))}

            {/* Loading bubble */}
            {isLoading && (
              <Flex justify="flex-start" align="flex-end" gap={2}>
                <Flex
                  w="24px"
                  h="24px"
                  borderRadius="full"
                  bg="green.500"
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon as={FiZap} color="white" boxSize={3} />
                </Flex>

                <Box bg={aiMsgBg} borderRadius="18px 18px 18px 4px" px={4} py={3}>
                  <HStack spacing={1}>
                    {[0, 1, 2].map((i) => (
                      <Box
                        key={i}
                        w="6px"
                        h="6px"
                        borderRadius="full"
                        bg="gray.400"
                      />
                    ))}
                  </HStack>
                </Box>
              </Flex>
            )}

            <div ref={bottomRef} />
          </VStack>
        </Box>
      )}

      {/* ── Input ── */}
      <HStack
        spacing={2}
        p={2}
        bg={inputBg}
        border="1px solid"
        borderColor={sectionBorder}
        borderRadius="xl"
        _focusWithin={{
          borderColor: "green.400",
          shadow: "0 0 0 2px rgba(16,185,129,0.15)",
        }}
        transition="all 0.15s"
      >
        <Input
          placeholder={t("askAI.placeholder")}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          variant="unstyled"
          fontSize="sm"
          px={2}
          isDisabled={isLoading}
        />

        <Flex align="center" gap={2} flexShrink={0}>
          <Text fontSize="11px" color={labelColor} display={{ base: "none", md: "block" }}>
            <Kbd fontSize="10px">Enter</Kbd> {t("askAI.enterHint")}
          </Text>

          <IconButton
            icon={isLoading ? <Spinner size="xs" /> : <ArrowForwardIcon />}
            aria-label="Send"
            size="sm"
            colorScheme="green"
            borderRadius="lg"
            isDisabled={!input.trim() || isLoading}
            onClick={() => handleSend()}
          />
        </Flex>
      </HStack>
    </VStack>
  );
}