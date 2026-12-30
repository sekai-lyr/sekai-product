package com.example.demo.agent.search;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** 标题/摘要清洗：去 CDATA、去标签、解 HTML 实体、压空白。 */
public final class HtmlText {

    private static final Pattern CDATA = Pattern.compile("<!\\[CDATA\\[(.*?)]]>", Pattern.DOTALL);
    private static final Pattern TAG = Pattern.compile("<[^>]+>", Pattern.DOTALL);
    private static final Pattern WS = Pattern.compile("[\\s\\u00a0]+");
    private static final Pattern NUM_ENT = Pattern.compile("&#(x?)([0-9a-fA-F]+);");

    private HtmlText() {
    }

    /** 清洗并按 maxLen 截断；maxLen <= 0 表示不截断。 */
    public static String clean(String raw, int maxLen) {
        if (raw == null) return "";
        String s = CDATA.matcher(raw).replaceAll("$1");
        s = TAG.matcher(s).replaceAll(" ");
        s = decode(s);
        s = WS.matcher(s).replaceAll(" ").trim();
        if (maxLen > 0 && s.length() > maxLen) {
            s = s.substring(0, maxLen) + "…";
        }
        return s;
    }

    /** 解常见 HTML 实体。搜索引擎摘要里 &amp; 和 &#39; 极常见，不处理会原样念给用户。 */
    public static String decode(String s) {
        if (s == null || s.indexOf('&') < 0) return s;
        String r = s.replace("&nbsp;", " ")
                .replace("&quot;", "\"")
                .replace("&apos;", "'")
                .replace("&#39;", "'")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&amp;", "&");

        Matcher m = NUM_ENT.matcher(r);
        StringBuilder sb = new StringBuilder();
        while (m.find()) {
            String replacement = "";
            try {
                int cp = m.group(1).isEmpty()
                        ? Integer.parseInt(m.group(2))
                        : Integer.parseInt(m.group(2), 16);
                if (cp > 0 && cp <= 0x10FFFF && !(cp >= 0xD800 && cp <= 0xDFFF)) {
                    replacement = new String(Character.toChars(cp));
                }
            } catch (IllegalArgumentException ignored) {
                // NumberFormatException 是它的子类，多捕获会编译失败；畸形实体直接丢弃，不要因为一个坏字符中断整条结果
            }
            m.appendReplacement(sb, Matcher.quoteReplacement(replacement));
        }
        m.appendTail(sb);
        return sb.toString();
    }
}
