"""Start from a workstation with the Python MCP SDK. stdio only."""
import os
from typing import Literal
from mcp.server.fastmcp import FastMCP
from lingua_device import target,draft

mcp=FastMCP("lfai-lingua")
Scene=Literal['cafe','rail','hotel','office']
Lesson=Literal['cafe','rail','hotel','office','train']

@mcp.tool()
def lingua_status(scene:Lesson,local:bool=False)->dict:
    """Read device readiness. No screen capture or foreground activity."""
    if not os.getenv('LINGUA_ADB_SERIAL'):return {'ready':False,'reason':'device_not_configured'}
    return target(os.environ['LINGUA_ADB_SERIAL'],scene,local)

@mcp.tool()
def lingua_open(scene:Lesson,local:bool=False)->dict:
    """Bring the selected lesson to the foreground on the configured Galaxy when requested."""
    return target(os.environ['LINGUA_ADB_SERIAL'],scene,local,True)

@mcp.tool()
def lingua_episode(scene:Scene)->dict:
    """Write a reusable five-cut Galaxy storyboard and Tistory HTML draft with canonical dialogue only."""
    return draft(scene)

if __name__=='__main__':mcp.run(transport='stdio')
