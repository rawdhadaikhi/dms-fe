// components/VersionHistory/VersionSidebar.tsx
// Fixes:
//   Issue 1: "All Versions" filter — now functional with 3 options
//   Issue 5: sidebar height — flex layout fixed so toggle never scrolls off

import {
  Box, Flex, Text, VStack, Switch,
  Drawer, DrawerOverlay, DrawerContent, DrawerCloseButton,
  Menu, MenuButton, MenuList, MenuItem, Button,
  useColorModeValue, useBreakpointValue,
} from "@chakra-ui/react";
import { ChevronDownIcon } from "@chakra-ui/icons";
import { useTranslation } from "react-i18next";
import type { VersionGroup, VersionFilter } from "../../hooks/useVersionHistory";
import VersionGroupSection from "./VersionGroupSection";

interface VersionSidebarProps {
  groups:         VersionGroup[];
  selectedId:     string;
  showDiff:       boolean;
  restoredId:     string | null;
  activeFilter:   VersionFilter;
  onFilterChange: (f: VersionFilter) => void;
  isOpen?:        boolean;
  onClose?:       () => void;
  onSelect:       (id: string) => void;
  onRestore:      (id: string) => Promise<void>;
  onDelete:       (id: string) => Promise<void>;
  onRename:       (id: string, label: string) => Promise<void>;
  onToggleDiff:   () => void;
}

// ── Inner panel ───────────────────────────────────────────────────────────────

function SidebarContent({
  groups,
  selectedId,
  showDiff,
  restoredId,
  activeFilter,
  onFilterChange,
  onSelect,
  onRestore,
  onDelete,
  onRename,
  onToggleDiff,
}: Omit<VersionSidebarProps, "isOpen" | "onClose">) {
  const { t } = useTranslation();

  const bg          = useColorModeValue("white",    "gray.800");
  const border      = useColorModeValue("gray.200", "gray.700");
  const textPrimary = useColorModeValue("gray.800", "gray.100");
  const textMuted   = useColorModeValue("gray.500", "gray.400");

  // Moved inside the component so t() is in scope and labels re-render on language change.
  // Previously this was a module-level const with hardcoded strings.
  const FILTER_LABELS: Record<VersionFilter, string> = {
    all:    t("versionHistory.filters.all",    "All versions"),
    manual: t("versionHistory.filters.manual", "Named only"),
    auto:   t("versionHistory.filters.auto",   "Auto-saved"),
  };

  return (
    /*
      Issue 5 fix:
      - Outer Flex is direction="column" with h="100%" and overflow="hidden"
      - Middle scroll box has flex={1} AND minH={0}
        minH={0} is the critical CSS fix: by default flex children have
        minHeight:auto which prevents them from shrinking below content size.
        Setting minH={0} allows the box to shrink and respect flex constraints,
        making the footer always visible without scrolling.
    */
    <Flex direction="column" h="100%" maxH="100%" overflow="hidden" bg={bg}>

      {/* ── Header ──────────────────────────────────────────────────── */}
      <Box px={4} pt={4} pb={3} borderBottom="0.5px solid" borderColor={border} flexShrink={0}>
        <Text fontSize="14px" fontWeight="600" color={textPrimary} mb={3}>
          {t("versionHistory.title", "Version history")}
        </Text>

        {/*
          Issue 1 fix: filter pill is now a real Menu with 3 options.
          Selecting "All versions", "Named only", or "Auto-saved" updates
          activeFilter in the hook which recomputes filteredGroups.
        */}
        <Menu placement="bottom-start" isLazy>
          <MenuButton
            as={Button}
            rightIcon={<ChevronDownIcon />}
            size="sm"
            variant="outline"
            w="full"
            fontWeight="500"
            fontSize="13px"
            color={textMuted}
            borderColor={border}
            _hover={{ bg: useColorModeValue("gray.50", "gray.700") }}
            textAlign="left"
            justifyContent="space-between"
          >
            {FILTER_LABELS[activeFilter]}
          </MenuButton>
          <MenuList fontSize="sm" minW="160px" zIndex={1400}>
            {(Object.keys(FILTER_LABELS) as VersionFilter[]).map((f) => (
              <MenuItem
                key={f}
                onClick={() => onFilterChange(f)}
                fontWeight={activeFilter === f ? "600" : "400"}
                color={activeFilter === f ? useColorModeValue("blue.600", "blue.300") : undefined}
              >
                {FILTER_LABELS[f]}
              </MenuItem>
            ))}
          </MenuList>
        </Menu>
      </Box>

      {/* ── Scrollable version list — flex={1} minH={0} is the fix ──── */}
      <Box flex={1} minH={0} overflowY="auto" py={2} px={1}>
        <VStack spacing={0} align="stretch">
          {groups.length === 0 ? (
            <Text fontSize="12px" color={textMuted} textAlign="center" py={8}>
              {activeFilter === "all"
                ? t("versionHistory.noVersions",       "No versions yet")
                : t("versionHistory.noVersionsFilter", "No versions match this filter")}
            </Text>
          ) : (
            groups.map((group, i) => (
              <VersionGroupSection
                key={i}
                group={group}
                selectedId={selectedId}
                restoredId={restoredId}
                onSelect={onSelect}
                onRestore={onRestore}
                onDelete={onDelete}
                onRename={onRename}
              />
            ))
          )}
        </VStack>
      </Box>

      {/* ── Footer: diff toggle — always visible ────────────────────── */}
      <Flex
        align="center"
        gap={3}
        px={4}
        py={3}
        borderTop="0.5px solid"
        borderColor={border}
        flexShrink={0}
        bg={bg}
      >
        <Switch
          size="sm"
          isChecked={showDiff}
          onChange={onToggleDiff}
          colorScheme="blue"
          aria-label={t("versionHistory.showChanges", "Show changes")}
        />
        <Text fontSize="13px" color={textMuted} fontWeight="500">
          {t("versionHistory.showChanges", "Show changes")}
        </Text>
      </Flex>
    </Flex>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export default function VersionSidebar({
  isOpen = false,
  onClose,
  ...props
}: VersionSidebarProps) {
  const { t } = useTranslation();
  const isMobile = useBreakpointValue({ base: true, md: false });
  const border   = useColorModeValue("gray.200", "gray.700");

  if (isMobile) {
    return (
      <Drawer isOpen={isOpen} placement="right" onClose={onClose ?? (() => {})} size="xs">
        <DrawerOverlay />
        <DrawerContent maxW="320px">
          <DrawerCloseButton aria-label={t("common.close", "Close")} />
          <Box h="full" pt={8}>
            <SidebarContent {...props} />
          </Box>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    /*
      Issue 5 fix: desktop wrapper uses display="flex" not display="block"
      so the inner SidebarContent's h="100%" is correctly resolved.
      With display="block", h="100%" has no flex context to resolve against.
    */
    <Flex
      direction="column"
      w={{ md: "280px", lg: "320px", xl: "340px" }}
      flexShrink={0}
      h="100%"
      borderLeft="0.5px solid"
      borderColor={border}
      overflow="hidden"
      display={{ base: "none", md: "flex" }}
    >
      <SidebarContent {...props} />
    </Flex>
  );
}