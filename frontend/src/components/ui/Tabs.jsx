import { useId, useRef } from "react";

export default function Tabs({
  tabs = [],
  activeTab,
  onChange,
  label = "Sections",
  className = "",
}) {
  const baseId = useId();
  const tabRefs = useRef([]);

  if (tabs.length === 0) return null;

  const activeIndex = Math.max(
    0,
    tabs.findIndex((t) => String(t.id ?? t.value) === String(activeTab))
  );
  const currentTab = tabs[activeIndex];
  const currentId = currentTab.id ?? currentTab.value;

  function focusAndSelect(index) {
    const target = tabs[index];
    if (!target) return;
    tabRefs.current[index]?.focus();
    onChange?.(target.id ?? target.value);
  }

  function handleKeyDown(event, index) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      focusAndSelect((index + 1) % tabs.length);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusAndSelect((index - 1 + tabs.length) % tabs.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusAndSelect(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusAndSelect(tabs.length - 1);
    }
  }

  return (
    <div className={`ui-tabs ${className}`.trim()}>
      <div className="ui-tabs__list" role="tablist" aria-label={label}>
        {tabs.map((tab, index) => {
          const tabKey = tab.id ?? tab.value;
          const isSelected = String(tabKey) === String(currentId);
          return (
            <button
              key={tabKey}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`${baseId}-tab-${tabKey}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              className="ui-tabs__tab"
              onClick={() => onChange?.(tabKey)}
              onKeyDown={(e) => handleKeyDown(e, index)}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && <span className="ui-tabs__count">{tab.count}</span>}
            </button>
          );
        })}
      </div>

      {currentTab.content !== undefined && (
        <div
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${currentId}`}
          tabIndex={0}
          className="ui-tabs__panel"
        >
          {currentTab.content}
        </div>
      )}
    </div>
  );
}
