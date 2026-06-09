// components/VersionHistory/VersionToolbar.tsx
// Fully responsive top toolbar.
// Mobile:  back icon | doc name (truncated) | history icon (opens drawer)
// Tablet:  back | doc name | "Version history" | restore btn
// Desktop: back | doc name | "Version history" (center) | restore btn

import {
  Flex, HStack, Text, IconButton, Button,
  useColorModeValue, Tooltip, useBreakpointValue,
} from "@chakra-ui/react";
import { ArrowBackIcon, HamburgerIcon } from "@chakra-ui/icons";
import { FiRotateCcw } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import type { VersionDetail } from "../../types/versionHistory";

interface VersionToolbarProps {
  docName:         string;
  selectedVersion: VersionDetail | null;
  onBack:          () => void;
  onRestore:       (id: string) => Promise<void>;
  onOpenSidebar?:  () => void;   // mobile: open sidebar drawer
  isSidebarOpen?:  boolean;
}

export default function VersionToolbar({
  docName,
  selectedVersion,
  onBack,
  onRestore,
  onOpenSidebar,
  isSidebarOpen,
}: VersionToolbarProps) {
  const { t }     = useTranslation();
  const isMobile  = useBreakpointValue({ base: true, md: false });

  const bg          = useColorModeValue("white",    "gray.800");
  const border      = useColorModeValue("gray.200", "gray.700");
  const textPrimary = useColorModeValue("gray.800", "gray.100");
  const textMuted   = useColorModeValue("gray.500", "gray.400");

  const isNonCurrent = selectedVersion && !selectedVersion.isCurrent;

  return (
    <Flex
      h={{ base: "52px", md: "48px" }}
      flexShrink={0}
      bg={bg}
      borderBottom="0.5px solid"
      borderColor={border}
      px={{ base: 3, md: 4 }}
      align="center"
      justify="space-between"
      gap={{ base: 2, md: 4 }}
    >
      {/* ── Left: back + doc name ─────────────────────────────────────── */}
      <HStack spacing={{ base: 1, md: 2 }} minW={0} flex={1}>
        <Tooltip
          label={t("common.back", "Back to document")}
          fontSize="xs"
          placement="bottom"
          isDisabled={isMobile}
        >
          <IconButton
            aria-label={t("common.back", "Back")}
            icon={<ArrowBackIcon />}
            size="sm"
            variant="ghost"
            colorScheme="gray"
            onClick={onBack}
            flexShrink={0}
          />
        </Tooltip>

        <Text
          fontSize={{ base: "xs", md: "sm" }}
          fontWeight="500"
          color={textPrimary}
          noOfLines={1}
          maxW={{ base: "130px", sm: "200px", md: "280px", lg: "400px" }}
        >
          {docName}
        </Text>
      </HStack>

      {/* ── Centre: page title (hidden on mobile) ─────────────────────── */}
      <Text
        fontSize="sm"
        fontWeight="500"
        color={textMuted}
        flexShrink={0}
        display={{ base: "none", md: "block" }}
      >
        {t("versionHistory.title", "Version history")}
      </Text>

      {/* ── Right: restore btn (desktop/tablet) + sidebar toggle (mobile) */}
      <Flex flex={1} justify="flex-end" gap={2} align="center">
        {/* Restore button — desktop/tablet only, shown when non-current */}
        {isNonCurrent && (
          <Button
            leftIcon={<FiRotateCcw size={13} />}
            size={{ base: "xs", md: "sm" }}
            fontSize={{ base: "11px", md: "xs" }}
            fontWeight="500"
            colorScheme="blue"
            variant="solid"
            onClick={() => onRestore(selectedVersion._id)}
            display={{ base: "none", sm: "flex" }}
          >
            {t("versionHistory.restore", "Restore this version")}
          </Button>
        )}

        {/* Mobile: small restore icon button */}
        {isNonCurrent && (
          <IconButton
            aria-label={t("versionHistory.restore", "Restore")}
            icon={<FiRotateCcw size={14} />}
            size="sm"
            colorScheme="blue"
            variant="solid"
            onClick={() => onRestore(selectedVersion._id)}
            display={{ base: "flex", sm: "none" }}
          />
        )}

        {/* Mobile: sidebar toggle button */}
        <IconButton
          aria-label="Toggle version history"
          icon={<HamburgerIcon />}
          size="sm"
          variant={isSidebarOpen ? "solid" : "ghost"}
          colorScheme={isSidebarOpen ? "blue" : "gray"}
          onClick={onOpenSidebar}
          display={{ base: "flex", md: "none" }}
        />
      </Flex>
    </Flex>
  );
}