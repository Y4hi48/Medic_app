// Icon replacement utility
export const replaceIconPlaceholders = (text: string): string => {
  const iconMap = {
    '{{checkIcon}}': '<img src="/icons/check-box-with-check_2611-fe0f.png" alt="☑️" class="inline-block w-4 h-4 mr-1" />',
    '{{giftIcon}}': '<img src="/icons/wrapped-gift_1f381.png" alt="🎁" class="inline-block w-4 h-4 mr-1" />',
    '{{lockIcon}}': '<img src="/icons/locked_1f512.png" alt="🔒" class="inline-block w-4 h-4 mr-1" />',
    '{{lightningIcon}}': '<img src="/icons/high-voltage_26a1.png" alt="⚡" class="inline-block w-4 h-4 mr-1" />',
    '{{thumbsUpIcon}}': '<img src="/icons/thumbs-up_1f44d.png" alt="👍" class="inline-block w-4 h-4 mr-1" />'
  };

  let result = text;
  Object.entries(iconMap).forEach(([placeholder, replacement]) => {
    // Escape curly braces for regex
    const escapedPlaceholder = placeholder.replace(/[{}]/g, '\\$&');
    const regex = new RegExp(escapedPlaceholder, 'g');
    result = result.replace(regex, replacement);
  });
  
  return result;
}; 